import './env.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { del } from '@vercel/blob';
import { handleUpload } from '@vercel/blob/client';
import { db, dataMode, UPLOAD_DIR } from './db.js';
import { aiVideoEnabled, startGreeting } from './aivideo.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
if (!process.env.JWT_SECRET) console.warn('JWT_SECRET is not set. Using a development secret: set one in apps/api/.env before going live.');

// Uploaded files go to Vercel Blob when its token is set (on Vercel), and to the
// local uploads folder otherwise.
const uploadMode = process.env.BLOB_READ_WRITE_TOKEN ? 'blob' : 'local';
const BLOB_URL = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const pending = []; // file deletions to finish before a reply is sent

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '1mb' }));
if (uploadMode === 'local') app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

// Every API request: read the data first, and write any change before replying.
// (On Vercel the server may stop the moment the reply is sent.)
app.use('/api', async (req, res, next) => {
  try { await db.load(); } catch (err) { return res.status(503).json({ error: err.message }); }
  const send = res.json.bind(res);
  res.json = (body) => {
    Promise.all(pending.splice(0)).then(() => db.flush()).then(() => send(body), (err) => { console.error(err); res.status(500); send({ error: 'The change could not be saved. Try again.' }); });
    return res;
  };
  next();
});

/* ---------- helpers ---------- */
const str = (v, max = 300) => String(v ?? '').trim().slice(0, max);
const tri = (v, max = 300) => ({ en: str(v?.en, max), si: str(v?.si, max), ta: str(v?.ta, max) });
const fail = (res, status, message) => res.status(status).json({ error: message });
const findLesson = (id) => { for (const p of db.programs) { const i = p.lessons.findIndex((l) => l.id === id); if (i >= 0) return { program: p, index: i, lesson: p.lessons[i] }; } return null; };
function removeUpload(url) {
  if (!url) return;
  if (BLOB_URL.test(url)) pending.push(del(url).catch(() => {}));
  else if (url.startsWith('/uploads/')) fs.rm(path.join(UPLOAD_DIR, path.basename(url)), { force: true }, () => {});
}

// Receives one uploaded file and calls done(url).
// Local: the file arrives in this request and is saved to the uploads folder.
// Vercel: the browser has already sent the file to Vercel Blob, and this request
// only carries its address.
function takeFile(req, res, { name, maxMb, accept, wrong, urlOk }, done) {
  if (req.is('application/json')) {
    const url = String(req.body?.url || '');
    if (uploadMode !== 'blob' || !BLOB_URL.test(url) || !urlOk.test(new URL(url).pathname)) return fail(res, 400, wrong);
    return done(url);
  }
  multer({
    storage: multer.diskStorage({ destination: UPLOAD_DIR, filename: (_r, f, cb) => cb(null, name(f)) }),
    limits: { fileSize: maxMb * 1024 * 1024 },
    fileFilter: (_r, f, cb) => (accept(f) ? cb(null, true) : cb(new Error(wrong)))
  }).single('file')(req, res, (err) => {
    if (err) return fail(res, 400, err.code === 'LIMIT_FILE_SIZE' ? `The file is larger than ${maxMb} MB.` : err.message);
    if (!req.file) return fail(res, 400, 'Choose a file to upload.');
    done(`/uploads/${req.file.filename}`);
  });
}

/* ---------- sign-in ---------- */
const attempts = new Map();
function tooManyAttempts(ip) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((t) => now - t < 60_000);
  recent.push(now);
  attempts.set(ip, recent);
  return recent.length > 8;
}
function requireAdmin(req, res, next) {
  try {
    req.admin = jwt.verify((req.headers.authorization || '').replace(/^Bearer\s+/i, ''), JWT_SECRET);
    next();
  } catch {
    fail(res, 401, 'Sign in to continue.');
  }
}
app.post('/api/auth/login', (req, res) => {
  if (tooManyAttempts(req.ip)) return fail(res, 429, 'Too many attempts. Wait a minute and try again.');
  const email = str(req.body.email, 120).toLowerCase();
  const password = String(req.body.password || '');
  // ADMIN_EMAIL and ADMIN_PASSWORD, when set, always work, so the password can be changed from the host's settings.
  const fromEnv = process.env.ADMIN_PASSWORD && email === (process.env.ADMIN_EMAIL || '').toLowerCase() && password === process.env.ADMIN_PASSWORD;
  const admin = db.admins.find((a) => a.email === email);
  if (!fromEnv && (!admin || !bcrypt.compareSync(password, admin.passwordHash))) return fail(res, 401, 'That email and password do not match.');
  res.json({ token: jwt.sign({ sub: admin?.id || 'env', email }, JWT_SECRET, { expiresIn: '7d' }), email });
});

/* ---------- public ---------- */
// Everything the public site needs, in one request.
app.get('/api/site', (_req, res) => res.json({ profile: db.profile, programs: db.programs, voice: db.voice, aiVideo: aiVideoEnabled(), uploads: uploadMode }));
// A quick check of how this server is set up: open /api/health in the browser.
app.get('/api/health', (_req, res) => res.json({ ok: true, data: dataMode, uploads: uploadMode }));

// Vercel Blob uploads: the browser asks here for permission to send one file
// straight to the Blob store. Only a signed-in admin gets it.
app.post('/api/blob-upload', async (req, res) => {
  if (uploadMode !== 'blob') return fail(res, 400, 'Blob storage is not set up.');
  try {
    const out = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (_pathname, clientPayload) => {
        jwt.verify(String(clientPayload || ''), JWT_SECRET);
        return {
          addRandomSuffix: true,
          maximumSizeInBytes: 300 * 1024 * 1024,
          allowedContentTypes: ['application/pdf', 'video/mp4', 'video/webm', 'model/gltf-binary', 'application/octet-stream', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/wav', 'audio/x-wav', 'audio/webm', 'audio/ogg']
        };
      },
      onUploadCompleted: async () => {}
    });
    res.status(200).json(out);
  } catch (err) {
    fail(res, 400, err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError' ? 'Sign in again to upload.' : err.message);
  }
});

app.post('/api/messages', (req, res) => {
  const name = str(req.body.name, 80), phone = str(req.body.phone, 20), message = str(req.body.message, 800);
  if (name.length < 2) return fail(res, 400, 'name');
  if (phone.replace(/\D/g, '').length < 9) return fail(res, 400, 'phone');
  const program = db.programs.find((p) => p.id === req.body.programId);
  db.messages.unshift({ id: crypto.randomUUID(), name, phone, message, program: program ? program.title.en : '', createdAt: new Date().toISOString(), read: false });
  db.save();
  res.status(201).json({ ok: true });
});

/* ---------- admin ---------- */
const admin = express.Router();
admin.use(requireAdmin);

admin.put('/profile', (req, res) => {
  const b = req.body, p = db.profile;
  if (str(b.name, 80).length < 2) return fail(res, 400, 'Enter the teacher’s name.');
  const greetingBefore = JSON.stringify(p.greeting);
  Object.assign(p, {
    brand: str(b.brand, 40) || p.brand, name: str(b.name, 80),
    role: tri(b.role, 80), headline: tri(b.headline, 140), intro: tri(b.intro, 300), about: tri(b.about, 2000), greeting: tri(b.greeting, 400),
    quals: (Array.isArray(b.quals) ? b.quals : []).map((q) => tri(q, 160)).filter((q) => q.en || q.si || q.ta).slice(0, 10),
    phone: str(b.phone, 30), whatsapp: str(b.whatsapp, 20).replace(/\D/g, ''), email: str(b.email, 120), address: tri(b.address, 160), hours: tri(b.hours, 160)
  });
  // The old clips speak the old words.
  if (greetingBefore !== JSON.stringify(p.greeting) && Object.values(p.greetingClips).some(Boolean)) {
    Object.values(p.greetingClips).forEach(removeUpload);
    p.greetingClips = { en: null, si: null, ta: null };
    p.ai = { status: 'stale', error: '' };
  }
  db.save();
  res.json(p);
});

admin.post('/greeting', (req, res) => {
  const { error } = startGreeting(Boolean(req.body?.fresh));
  return error ? fail(res, 400, error) : res.json(db.profile);
});

admin.post('/programs/:pid/lessons', (req, res) => {
  const program = db.programs.find((p) => p.id === req.params.pid);
  if (!program) return fail(res, 404, 'This class could not be found.');
  const title = tri(req.body.title, 140);
  if (!title.en && !title.si && !title.ta) return fail(res, 400, 'Enter the lesson title in at least one language.');
  const lesson = { id: crypto.randomUUID(), title, notesUrl: null, tuteUrl: null, videoUrl: str(req.body.videoUrl, 300) };
  program.lessons.push(lesson);
  db.save();
  res.status(201).json(lesson);
});

admin.put('/lessons/:id', (req, res) => {
  const found = findLesson(req.params.id);
  if (!found) return fail(res, 404, 'This lesson could not be found.');
  const title = tri(req.body.title, 140);
  if (!title.en && !title.si && !title.ta) return fail(res, 400, 'Enter the lesson title in at least one language.');
  const link = str(req.body.videoUrl, 300);
  if (link !== found.lesson.videoUrl) removeUpload(found.lesson.videoUrl);
  Object.assign(found.lesson, { title, videoUrl: link });
  db.save();
  res.json(found.lesson);
});

admin.post('/lessons/:id/move', (req, res) => {
  const found = findLesson(req.params.id);
  if (!found) return fail(res, 404, 'This lesson could not be found.');
  const to = found.index + (req.body.up ? -1 : 1), list = found.program.lessons;
  if (to >= 0 && to < list.length) { [list[found.index], list[to]] = [list[to], list[found.index]]; db.save(); }
  res.json({ ok: true });
});

admin.delete('/lessons/:id', (req, res) => {
  const found = findLesson(req.params.id);
  if (!found) return fail(res, 404, 'This lesson could not be found.');
  const [gone] = found.program.lessons.splice(found.index, 1);
  [gone.notesUrl, gone.tuteUrl, gone.videoUrl].forEach(removeUpload);
  db.save();
  res.json({ ok: true });
});

const KINDS = {
  notes: { field: 'notesUrl', types: ['application/pdf'], mb: 25, ext: '.pdf', wrong: 'Choose a PDF file.', urlOk: /\.pdf$/i },
  tute: { field: 'tuteUrl', types: ['application/pdf'], mb: 25, ext: '.pdf', wrong: 'Choose a PDF file.', urlOk: /\.pdf$/i },
  video: { field: 'videoUrl', types: ['video/mp4', 'video/webm'], mb: 300, ext: '.mp4', wrong: 'Choose an MP4 or WebM video.', urlOk: /\.(mp4|webm)$/i }
};

admin.post('/lessons/:id/file/:kind', (req, res) => {
  const found = findLesson(req.params.id), kind = KINDS[req.params.kind];
  if (!found || !kind) return fail(res, 404, 'This lesson could not be found.');
  takeFile(req, res, {
    name: (f) => `${req.params.kind}-${crypto.randomBytes(6).toString('hex')}${f.mimetype === 'video/webm' ? '.webm' : kind.ext}`,
    maxMb: kind.mb, accept: (f) => kind.types.includes(f.mimetype), wrong: kind.wrong, urlOk: kind.urlOk
  }, (url) => {
    removeUpload(found.lesson[kind.field]);
    found.lesson[kind.field] = url;
    db.save();
    res.json(found.lesson);
  });
});
admin.delete('/lessons/:id/file/:kind', (req, res) => {
  const found = findLesson(req.params.id), kind = KINDS[req.params.kind];
  if (!found || !kind) return fail(res, 404, 'This lesson could not be found.');
  removeUpload(found.lesson[kind.field]);
  found.lesson[kind.field] = kind.field === 'videoUrl' ? '' : null;
  db.save();
  res.json(found.lesson);
});

// The teacher's own 3D character: a rigged, full-body GLB (for example from Avaturn).
admin.post('/avatar', (req, res) => {
  takeFile(req, res, { name: () => `avatar-${Date.now()}.glb`, maxMb: 80, accept: (f) => /\.glb$/i.test(f.originalname), wrong: 'Choose a .glb file.', urlOk: /\.glb$/i }, (url) => {
    removeUpload(db.profile.avatarUrl);
    db.profile.avatarUrl = url;
    db.save();
    res.json(db.profile);
  });
});
admin.delete('/avatar', (_req, res) => {
  removeUpload(db.profile.avatarUrl);
  db.profile.avatarUrl = null;
  db.save();
  res.json(db.profile);
});

/* The smart board lesson's voice-over. Each step can have its own wording and a
   recorded audio clip in each language. */
const LANGS = ['en', 'si', 'ta'];
const AUDIO_EXT = { 'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/aac': '.m4a', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/webm': '.webm', 'video/webm': '.webm', 'audio/ogg': '.ogg' };
const stepIndex = (req) => { const i = Number(req.params.index); return Number.isInteger(i) && i >= 0 && i < 40 ? i : -1; };

admin.put('/voice/:index/text', (req, res) => {
  const i = stepIndex(req);
  if (i < 0) return fail(res, 400, 'That step does not exist.');
  db.voice.say[i] = tri(req.body.say, 600);
  db.save();
  res.json(db.voice);
});
admin.post('/voice/:index/audio/:lang', (req, res) => {
  const i = stepIndex(req), lang = req.params.lang;
  if (i < 0 || !LANGS.includes(lang)) return fail(res, 400, 'That step does not exist.');
  takeFile(req, res, {
    name: (f) => `voice-${lang}-${i}-${Date.now()}${AUDIO_EXT[f.mimetype.split(';')[0]] || '.webm'}`,
    maxMb: 15, accept: (f) => Boolean(AUDIO_EXT[f.mimetype.split(';')[0]]), wrong: 'Choose an audio file: MP3, M4A, WAV, OGG or WebM.', urlOk: /\.(mp3|m4a|wav|webm|ogg)$/i
  }, (url) => {
    db.voice.audio[i] ??= {};
    removeUpload(db.voice.audio[i][lang]);
    db.voice.audio[i][lang] = url;
    db.save();
    res.json(db.voice);
  });
});
admin.delete('/voice/:index/audio/:lang', (req, res) => {
  const i = stepIndex(req), lang = req.params.lang;
  if (i < 0 || !LANGS.includes(lang)) return fail(res, 400, 'That step does not exist.');
  if (db.voice.audio[i]) { removeUpload(db.voice.audio[i][lang]); db.voice.audio[i][lang] = null; }
  db.save();
  res.json(db.voice);
});

admin.get('/messages', (_req, res) => res.json(db.messages));
admin.delete('/messages/:id', (req, res) => {
  const i = db.messages.findIndex((m) => m.id === req.params.id);
  if (i >= 0) db.messages.splice(i, 1);
  db.save();
  res.json({ ok: true });
});

app.use('/api/admin', admin);
app.use('/api', (_req, res) => fail(res, 404, 'Not found.'));

/* ---------- production: serve the built website from the same server ---------- */
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'web', 'dist');
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST));
  app.get('*', (_req, res) => res.sendFile(path.join(DIST, 'index.html')));
}
app.use((err, _req, res, _next) => {
  console.error(err);
  fail(res, err.type === 'entity.parse.failed' ? 400 : 500, 'Something went wrong on the server.');
});
export default app;
