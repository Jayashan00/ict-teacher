// Where the site's data lives.
//   - On your computer: a file, data/db.json, so there is nothing to install.
//   - On Vercel (or anywhere with KV_REST_API_URL and KV_REST_API_TOKEN set):
//     an Upstash Redis database, because Vercel cannot keep files on disk.
// The rest of the API only uses `db`, so nothing else changes between the two.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
import { seed } from './seed.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DATA_DIR = path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(ROOT, 'uploads');
export const ASSET_DIR = path.join(ROOT, 'assets');
const FILE = path.join(DATA_DIR, 'db.json');

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const KEY = process.env.DATA_KEY || 'ict-portfolio:data';
export const dataMode = REDIS_URL && REDIS_TOKEN ? 'redis' : 'file';

// With Redis, each request works on its own copy of the data. Vercel can run
// several requests on one server at the same moment, and if they shared one
// copy, a request that was only reading could wipe out a change another request
// had not finished saving. With the local file there is one shared copy.
const perRequest = new AsyncLocalStorage();
const shared = { state: null, dirty: false, pending: [] };
const box = () => (dataMode === 'redis' ? perRequest.getStore() : shared);

// Upstash's REST API: one POST with the Redis command as a JSON array.
async function redis(command) {
  const res = await fetch(REDIS_URL, { method: 'POST', headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(command) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`The database answered: ${data.error || res.status}`);
  return data.result;
}

function writeFile() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(shared.state, null, 1));
  fs.renameSync(tmp, FILE);
}

// Sites saved before the teacher's name was set still hold the placeholder: put his name in.
function named(state) {
  if (state.profile?.name !== 'Teacher Name') return false;
  state.profile.name = 'Yasiru Rathnayaka';
  return true;
}

export const db = {
  // Runs one request with its own working copy (see above).
  scope(fn) { return dataMode === 'redis' ? perRequest.run({ state: null, dirty: false, pending: [] }, fn) : fn(); },

  // Called at the start of every request.
  async load() {
    const b = box();
    if (dataMode === 'redis') {
      const raw = await redis(['GET', KEY]);
      if (raw) { b.state = typeof raw === 'string' ? JSON.parse(raw) : raw; if (named(b.state)) b.dirty = true; }
      else { b.state = seed(); await redis(['SET', KEY, JSON.stringify(b.state)]); }
      return;
    }
    if (b.state) return;
    if (process.env.VERCEL) throw new Error('No database is connected. In Vercel, open Storage, add an Upstash Redis database to this project, then redeploy.');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    if (fs.existsSync(FILE)) { b.state = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (named(b.state)) writeFile(); }
    else { b.state = seed(); writeFile(); console.log('Created data/db.json with the starting content.'); }
  },
  // Marks the data as changed. Files are written straight away; Redis is written
  // by flush(), which runs before the reply is sent.
  save() { if (dataMode === 'file') writeFile(); else box().dirty = true; },
  // Something to finish before replying, such as deleting an old uploaded file.
  defer(promise) { box().pending.push(promise); },
  async flush() {
    const b = box();
    // save first, so the data never points at a file that has already been deleted
    if (b.dirty) { await redis(['SET', KEY, JSON.stringify(b.state)]); b.dirty = false; }
    await Promise.all(b.pending.splice(0));
  },

  get profile() { return box().state.profile; },
  get programs() { return box().state.programs; },
  get messages() { return box().state.messages; },
  get admins() { return box().state.admins; },
  // the lesson voice-over: wording changes and recorded audio, one entry per step
  get voice() { const st = box().state; st.voice ??= { say: [], audio: [] }; return st.voice; }
};
