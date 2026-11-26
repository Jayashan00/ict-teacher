// Where the site's data lives.
//   - On your computer: a file, data/db.json, so there is nothing to install.
//   - On Vercel (or anywhere with KV_REST_API_URL and KV_REST_API_TOKEN set):
//     an Upstash Redis database, because Vercel cannot keep files on disk.
// The rest of the API only uses `db`, so nothing else changes between the two.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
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

let state = null;
let dirty = false;

// Upstash's REST API: one POST with the Redis command as a JSON array.
async function redis(command) {
  const res = await fetch(REDIS_URL, { method: 'POST', headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(command) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`The database answered: ${data.error || res.status}`);
  return data.result;
}

function writeFile() {
  const tmp = FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 1));
  fs.renameSync(tmp, FILE);
}

export const db = {
  // Called at the start of every request. With Redis the data is read fresh each
  // time, because each request may run on a different server.
  async load() {
    if (dataMode === 'redis') {
      const raw = await redis(['GET', KEY]);
      if (raw) state = typeof raw === 'string' ? JSON.parse(raw) : raw;
      else { state = seed(); await redis(['SET', KEY, JSON.stringify(state)]); }
      dirty = false;
      return;
    }
    if (state) return;
    if (process.env.VERCEL) throw new Error('No database is connected. In Vercel, open Storage, add an Upstash Redis database to this project, then redeploy.');
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    if (fs.existsSync(FILE)) state = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    else { state = seed(); writeFile(); console.log('Created data/db.json with the starting content.'); }
  },
  // Marks the data as changed. Files are written straight away; Redis is written
  // by flush(), which runs before the reply is sent.
  save() { if (dataMode === 'file') writeFile(); else dirty = true; },
  async flush() { if (dirty) { await redis(['SET', KEY, JSON.stringify(state)]); dirty = false; } },

  get profile() { return state.profile; },
  get programs() { return state.programs; },
  get messages() { return state.messages; },
  get admins() { return state.admins; },
  // the lesson voice-over: wording changes and recorded audio, one entry per step
  get voice() { state.voice ??= { say: [], audio: [] }; return state.voice; }
};
