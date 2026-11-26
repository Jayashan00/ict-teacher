import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { upload as blobUpload } from '@vercel/blob/client';
import { TEXT } from './i18n.js';

const TOKEN_KEY = 'ict.token', LANG_KEY = 'ict.lang';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* private mode */ } }
};
export const auth = { get token() { return store.get(TOKEN_KEY); }, set: (t) => store.set(TOKEN_KEY, t), clear: () => store.set(TOKEN_KEY, null) };

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  if (auth.token) headers.authorization = `Bearer ${auth.token}`;
  let payload = form;
  if (body) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
  let res;
  try {
    res = await fetch('/api' + path, { method, headers, body: payload });
  } catch {
    throw new Error('The server could not be reached. Check that the API is running, then try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path.startsWith('/admin')) auth.clear();
    throw Object.assign(new Error(data.error || 'Something went wrong. Try again.'), { status: res.status, code: data.error });
  }
  return data;
}

// Sends one file to the server. On your computer the file goes to the API.
// On Vercel (mode 'blob') it goes straight from the browser to Vercel Blob,
// which has no size limit problem, and the API is only told its address.
export async function sendFile(mode, path, file, name) {
  if (mode !== 'blob') {
    const form = new FormData();
    form.append('file', file, name);
    return api(path, { method: 'POST', form });
  }
  const contentType = /\.glb$/i.test(name) ? 'model/gltf-binary' : (file.type || 'application/octet-stream').split(';')[0];
  let blob;
  try {
    blob = await blobUpload(`uploads/${name}`, file, { access: 'public', handleUploadUrl: '/api/blob-upload', clientPayload: auth.token || '', contentType, multipart: file.size > 30 * 1024 * 1024 });
  } catch (err) {
    throw new Error(`The file could not be uploaded. ${err.message}`);
  }
  return api(path, { method: 'POST', body: { url: blob.url } });
}

const Site = createContext(null);

// Holds the site content (from the API) and the visitor's language.
export function SiteProvider({ children }) {
  const [site, setSite] = useState(null);
  const [error, setError] = useState(null);
  const [lang, setLangState] = useState(() => (['en', 'si', 'ta'].includes(store.get(LANG_KEY)) ? store.get(LANG_KEY) : 'si')); // the students are Sinhala speakers, so the site opens in Sinhala
  const reload = useCallback(() => api('/site').then((s) => { setSite(s); setError(null); return s; }, setError), []);
  useEffect(() => { reload(); }, [reload]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const value = useMemo(() => {
    const dict = TEXT[lang];
    return {
      site, error, reload, setSite, lang,
      setLang: (l) => { store.set(LANG_KEY, l); setLangState(l); },
      // fixed text: t('nav.home'); some entries are functions: t('lessons.count', 3)
      t: (key, arg) => { const v = dict[key] ?? TEXT.en[key] ?? key; return typeof v === 'function' ? v(arg) : v; },
      // text the teacher wrote in three languages; falls back to English, then anything
      tr: (o) => (o ? o[lang] || o.en || o.si || o.ta || '' : '')
    };
  }, [site, error, lang, reload]);
  return <Site.Provider value={value}>{children}</Site.Provider>;
}
export const useSite = () => useContext(Site);

// Turns a YouTube link into its embed address, or returns null for other links.
export function youtubeEmbed(url = '') {
  const m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}
