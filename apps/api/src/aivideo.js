// AI talking greeting (optional).
// With a D-ID API key in apps/api/.env, the teacher's face photo is turned into
// a lip-synced greeting clip in English, Sinhala and Tamil. Without a key this
// file does nothing.
//
// D-ID API used: POST /images, POST /talks, GET /talks/:id.
// See https://docs.d-id.com/reference/talks-overview
import fs from 'node:fs';
import path from 'node:path';
import { db, dataMode, UPLOAD_DIR, ASSET_DIR } from './db.js';

const API = 'https://api.d-id.com';
const key = () => process.env.DID_API_KEY || '';
const VOICES = () => ({ en: process.env.DID_VOICE_EN || 'en-IN-PrabhatNeural', si: process.env.DID_VOICE_SI || 'si-LK-SameeraNeural', ta: process.env.DID_VOICE_TA || 'ta-LK-KumarNeural' });
export const aiVideoEnabled = () => Boolean(key());

let running = false;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function did(pathname, options = {}) {
  const res = await fetch(API + pathname, { ...options, headers: { accept: 'application/json', authorization: `Basic ${key()}`, ...options.headers } });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.description || data.message || `The video service answered with status ${res.status}.`);
  return data;
}

// Makes the greeting clip for each language that does not have one yet.
export function startGreeting(fresh = false) {
  const p = db.profile;
  if (dataMode === 'redis') return { error: 'The talking greeting takes several minutes to generate, which Vercel does not allow. Generate it on your computer, then upload the clips.' };
  if (!aiVideoEnabled()) return { error: 'Add DID_API_KEY to apps/api/.env and restart the API to generate the talking greeting.' };
  if (running) return { error: 'The greeting is already being generated.' };
  running = true;
  if (fresh) {
    for (const url of Object.values(p.greetingClips)) if (url) fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true }, () => {});
    p.greetingClips = { en: null, si: null, ta: null };
  }
  p.ai = { status: 'working', error: '' };
  db.save();

  (async () => {
    try {
      const file = p.faceImage ? path.join(UPLOAD_DIR, path.basename(p.faceImage)) : path.join(ASSET_DIR, 'teacher-face.jpg');
      const form = new FormData();
      form.append('image', new Blob([fs.readFileSync(file)], { type: 'image/jpeg' }), 'teacher.jpg');
      const image = await did('/images', { method: 'POST', body: form });
      const voices = VOICES();
      for (const lang of ['en', 'si', 'ta']) {
        if (p.greetingClips[lang] || !p.greeting[lang]) continue;
        const talk = await did('/talks', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ source_url: image.url, script: { type: 'text', input: p.greeting[lang], provider: { type: 'microsoft', voice_id: voices[lang] } } })
        });
        console.log(`[greeting] ${lang}: created as ${talk.id}`);
        let result, last = '';
        for (let tries = 0; tries < 100; tries++) {
          await sleep(3000);
          result = await did(`/talks/${talk.id}`);
          if (result.status !== last) { last = result.status; console.log(`[greeting] ${talk.id} is ${last}`); }
          if (result.status === 'done') break;
          if (result.status === 'error' || result.status === 'rejected') throw new Error(result.error?.description || 'The video service could not animate this photo.');
        }
        if (result?.status !== 'done') throw new Error(`D-ID left the ${lang.toUpperCase()} clip waiting at "${result?.status}" for 5 minutes. Check your D-ID credits, then generate again to continue.`);
        const video = await fetch(result.result_url);
        if (!video.ok) throw new Error('The finished clip could not be downloaded.');
        const name = `greeting-${lang}-${Date.now()}.mp4`;
        fs.writeFileSync(path.join(UPLOAD_DIR, name), Buffer.from(await video.arrayBuffer()));
        p.greetingClips[lang] = `/uploads/${name}`;
        db.save();
      }
      p.ai = { status: 'ready', error: '' };
    } catch (err) {
      console.log(`[greeting] stopped. ${err.message}`);
      p.ai = { status: 'failed', error: err.message };
    } finally {
      running = false;
      db.save();
    }
  })();
  return { ok: true };
}
