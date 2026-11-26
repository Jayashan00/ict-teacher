import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, auth, sendFile, useSite } from '../lib.jsx';
import { withVoice } from '../three/lesson.js';

const LANG = [['en', 'English'], ['si', 'සිංහල'], ['ta', 'தமிழ்']];
const blank = () => ({ en: '', si: '', ta: '' });

// One piece of text in three languages.
function Tri({ label, value, onChange, area, hint }) {
  const Tag = area ? 'textarea' : 'input';
  return (
    <fieldset className="field tri">
      <legend>{label}</legend>
      {LANG.map(([code, name]) => (
        <label key={code}><span>{name}</span><Tag lang={code} value={value?.[code] || ''} onChange={(e) => onChange({ ...value, [code]: e.target.value })} /></label>
      ))}
      {hint && <small>{hint}</small>}
    </fieldset>
  );
}

function Lessons({ run }) {
  const { site } = useSite();
  const [pid, setPid] = useState('grade-10');
  const [editing, setEditing] = useState(null); // lesson id, or 'new'
  const [f, setF] = useState({ title: blank(), videoUrl: '' });
  const program = site.programs.find((p) => p.id === pid);
  const start = (l) => { setEditing(l ? l.id : 'new'); setF(l ? { title: { ...blank(), ...l.title }, videoUrl: l.videoUrl?.startsWith('/uploads/') ? '' : l.videoUrl || '' } : { title: blank(), videoUrl: '' }); };
  const save = (l) => run(async () => {
    if (l) await api(`/admin/lessons/${l.id}`, { method: 'PUT', body: { ...f, videoUrl: f.videoUrl || (l.videoUrl?.startsWith('/uploads/') ? l.videoUrl : '') } });
    else await api(`/admin/programs/${pid}/lessons`, { method: 'POST', body: f });
    setEditing(null);
  }, 'Lesson saved');
  const upload = (l, kind, file) => { if (file) run(() => sendFile(site.uploads, `/admin/lessons/${l.id}/file/${kind}`, file, file.name), 'File uploaded'); };

  const editor = (l) => (
    <div className="editor">
      <Tri label="Lesson title" value={f.title} onChange={(title) => setF({ ...f, title })} hint="Fill in at least one language. Empty languages show the English title." />
      <div className="field"><label htmlFor="vl">Video link (YouTube)</label><input id="vl" value={f.videoUrl} onChange={(e) => setF({ ...f, videoUrl: e.target.value })} placeholder="https://www.youtube.com/watch?v=…" /></div>
      {l && (
        <div className="uploads">
          {[['notes', 'Notes (PDF)', l.notesUrl, '.pdf'], ['tute', 'Tute (PDF)', l.tuteUrl, '.pdf'], ['video', 'Video file (MP4, instead of a link)', l.videoUrl?.startsWith('/uploads/') ? l.videoUrl : null, 'video/mp4,video/webm']].map(([kind, label, url, accept]) => (
            <div className="field" key={kind}>
              <label htmlFor={`up-${kind}`}>{label}</label>
              <input id={`up-${kind}`} type="file" accept={accept} onChange={(e) => upload(l, kind, e.target.files[0])} />
              {url && <small><a href={url} target="_blank" rel="noreferrer">Open current file</a>{' '}<button type="button" className="link-btn" onClick={() => run(() => api(`/admin/lessons/${l.id}/file/${kind}`, { method: 'DELETE' }), 'File removed')}>Remove</button></small>}
            </div>
          ))}
        </div>
      )}
      {!l && <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>Save the lesson first, then choose Edit to upload its notes and tute.</p>}
      <div className="btn-row"><button type="button" className="btn btn-small" onClick={() => save(l)}>Save lesson</button><button type="button" className="btn btn-line btn-small" onClick={() => setEditing(null)}>{l ? 'Done' : 'Cancel'}</button></div>
    </div>
  );

  return (
    <div>
      <div className="admin-bar">
        <div className="field"><label htmlFor="prog">Class</label>
          <select id="prog" value={pid} onChange={(e) => { setPid(e.target.value); setEditing(null); }}>
            <optgroup label="Ordinary Level">{site.programs.filter((p) => p.group === 'ol').map((p) => <option key={p.id} value={p.id}>{p.title.en} ({p.lessons.length})</option>)}</optgroup>
            <optgroup label="Advanced Level">{site.programs.filter((p) => p.group === 'al').map((p) => <option key={p.id} value={p.id}>{p.title.en} ({p.lessons.length})</option>)}</optgroup>
          </select>
        </div>
        <button className="btn" onClick={() => start(null)}>Add a lesson</button>
      </div>
      {editing === 'new' && <div className="form-section">{editor(null)}</div>}
      {program.lessons.length === 0 && editing !== 'new' && <div className="empty"><p className="lede">No lessons in {program.title.en} yet.</p><button className="btn" onClick={() => start(null)}>Add the first lesson</button></div>}
      <ol className="admin-lessons">
        {program.lessons.map((l, i) => (
          <li key={l.id}>
            <div className="admin-lesson">
              <span className="lesson-no">{String(i + 1).padStart(2, '0')}</span>
              <div><b>{l.title.en || l.title.si || l.title.ta}</b>
                <small>{['Notes', 'Tute', 'Video'].map((k, j) => <span key={k} className={[l.notesUrl, l.tuteUrl, l.videoUrl][j] ? 'tag tag-ok' : 'tag tag-plain'}>{k}{[l.notesUrl, l.tuteUrl, l.videoUrl][j] ? ' added' : ' missing'}</span>)}</small>
              </div>
              <div className="btn-row">
                <button className="btn btn-line btn-small" disabled={i === 0} onClick={() => run(() => api(`/admin/lessons/${l.id}/move`, { method: 'POST', body: { up: true } }))} aria-label={`Move ${l.title.en} up`}>Up</button>
                <button className="btn btn-line btn-small" disabled={i === program.lessons.length - 1} onClick={() => run(() => api(`/admin/lessons/${l.id}/move`, { method: 'POST', body: { up: false } }))} aria-label={`Move ${l.title.en} down`}>Down</button>
                <button className="btn btn-line btn-small" onClick={() => (editing === l.id ? setEditing(null) : start(l))}>Edit</button>
                <button className="btn btn-danger btn-small" onClick={() => window.confirm(`Delete “${l.title.en || 'this lesson'}” and its files?`) && run(() => api(`/admin/lessons/${l.id}`, { method: 'DELETE' }), 'Lesson deleted')}>Delete</button>
              </div>
            </div>
            {editing === l.id && editor(l)}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Profile({ run }) {
  const { site } = useSite();
  const [f, setF] = useState(site.profile);
  const p = site.profile;
  const set = (k) => (v) => setF({ ...f, [k]: v?.target ? v.target.value : v });
  const working = p.ai?.status === 'working';
  const { reload } = useSite();
  useEffect(() => { if (!working) return undefined; const id = setInterval(reload, 4000); return () => clearInterval(id); }, [working, reload]);
  const clips = Object.values(p.greetingClips || {}).filter(Boolean).length;
  const aiText = !site.aiVideo ? 'Not switched on. Add a D-ID API key to apps/api/.env and restart the API.'
    : working ? `Generating. ${clips} of 3 languages done. This takes a few minutes.`
    : p.ai?.status === 'failed' ? `The last attempt stopped: ${p.ai.error}`
    : p.ai?.status === 'stale' ? 'The greeting text changed, so the old clips were removed. Generate again.'
    : clips === 3 ? 'Ready in all three languages. Visitors see a “Play greeting” button on the home page.'
    : `${clips} of 3 languages generated.`;

  return (
    <form onSubmit={(e) => { e.preventDefault(); run(() => api('/admin/profile', { method: 'PUT', body: f }), 'Profile saved'); }}>
      <div className="form-section">
        <h2>Name and headline</h2>
        <div className="form-grid">
          <div className="field"><label htmlFor="pn">Teacher’s name</label><input id="pn" value={f.name} onChange={set('name')} /></div>
          <div className="field"><label htmlFor="pb">Site name (next to the logo)</label><input id="pb" value={f.brand} onChange={set('brand')} /></div>
        </div>
        <Tri label="Role" value={f.role} onChange={set('role')} />
        <Tri label="Headline on the home page" value={f.headline} onChange={set('headline')} />
        <Tri label="Line under the headline" value={f.intro} onChange={set('intro')} area />
      </div>
      <div className="form-section">
        <h2>About</h2>
        <Tri label="About the teacher" value={f.about} onChange={set('about')} area />
        {f.quals.map((q, i) => (
          <div key={i} className="qual-row">
            <Tri label={`Qualification ${i + 1}`} value={q} onChange={(v) => setF({ ...f, quals: f.quals.map((x, j) => (j === i ? v : x)) })} />
            <button type="button" className="btn btn-danger btn-small" onClick={() => setF({ ...f, quals: f.quals.filter((_, j) => j !== i) })}>Remove</button>
          </div>
        ))}
        <button type="button" className="btn btn-line btn-small" onClick={() => setF({ ...f, quals: [...f.quals, blank()] })}>Add a qualification</button>
      </div>
      <div className="form-section">
        <h2>Contact details</h2>
        <div className="form-grid">
          <div className="field"><label htmlFor="pp">Phone</label><input id="pp" value={f.phone} onChange={set('phone')} /></div>
          <div className="field"><label htmlFor="pw2">WhatsApp number</label><input id="pw2" value={f.whatsapp} onChange={set('whatsapp')} /><small>Digits only, with country code. For example 94771234567.</small></div>
          <div className="field"><label htmlFor="pe">Email</label><input id="pe" type="email" value={f.email} onChange={set('email')} /></div>
        </div>
        <Tri label="Location" value={f.address} onChange={set('address')} />
        <Tri label="Hours" value={f.hours} onChange={set('hours')} />
      </div>
      <div className="form-section">
        <h2>3D teacher</h2>
        <p>The full-body character who teaches at the smart board on the home page. Until you add the teacher’s own character, a plain stand-in figure is shown.</p>
        <div className="notice"><p><b>How to make the teacher’s own character: </b>go to avaturn.me, create an avatar from his photos, choose the body and outfit, and export it as a GLB file. Then upload that file here.</p></div>
        <div className="field" style={{ marginTop: '1rem' }}>
          <label htmlFor="glb">Character file (.glb)</label>
          <input id="glb" type="file" accept=".glb" onChange={(e) => { const file = e.target.files[0]; if (file) run(() => sendFile(site.uploads, '/admin/avatar', file, file.name), 'Character uploaded. Open the home page to see it teach.'); }} />
          <small>{p.avatarUrl ? 'A custom character is in use.' : 'Using the stand-in figure.'} {p.avatarUrl && <button type="button" className="link-btn" onClick={() => run(() => api('/admin/avatar', { method: 'DELETE' }), 'Back to the stand-in figure')}>Remove</button>}</small>
        </div>
      </div>
      <div className="form-section">
        <h2>Talking greeting</h2>
        <p>What the teacher says in the AI greeting video on the home page, in each language.</p>
        <Tri label="Greeting" value={f.greeting} onChange={set('greeting')} area />
        <div className="notice"><p><b>AI talking greeting: </b>{aiText}</p>
          {site.aiVideo && !working && <button type="button" className="btn btn-small" style={{ marginTop: '0.7rem' }} onClick={() => run(() => api('/admin/greeting', { method: 'POST', body: { fresh: clips === 3 } }), 'Generating the greeting')}>{clips === 3 ? 'Generate again' : clips > 0 ? 'Continue generating' : 'Generate greeting'}</button>}
        </div>
      </div>
      <div className="btn-row"><button className="btn">Save profile</button></div>
    </form>
  );
}

// The smart board lesson's voice-over: edit the words and record each step.
function Voice({ run, fail }) {
  const { site } = useSite();
  const [lang, setLang] = useState('si');
  const [drafts, setDrafts] = useState({});
  const [rec, setRec] = useState(null); // { index, recorder } while recording
  const lesson = withVoice(site.voice);

  const upload = (index, blob, name) => run(() => sendFile(site.uploads, `/admin/voice/${index}/audio/${lang}`, blob, name), 'Recording saved');
  async function start(index) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = () => { stream.getTracks().forEach((t) => t.stop()); const type = (recorder.mimeType || 'audio/webm').split(';')[0]; upload(index, new Blob(chunks, { type }), `voice-${lang}-${index}.${type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'}`); };
      recorder.start();
      setRec({ index, recorder });
    } catch { fail('The microphone could not be used. Allow microphone access in the browser, or upload an audio file instead.'); }
  }
  const stop = () => { rec?.recorder.stop(); setRec(null); };
  const saveText = (index) => run(() => api(`/admin/voice/${index}/text`, { method: 'PUT', body: { say: { ...lesson.steps[index].say, [lang]: drafts[`${lang}${index}`] } } }), 'Wording saved').then(() => setDrafts((d) => { const n = { ...d }; delete n[`${lang}${index}`]; return n; }));
  const recorded = lesson.steps.filter((st) => st.audio?.[lang]).length;

  return (
    <div>
      <div className="notice" style={{ marginBottom: '1.2rem' }}>
        <p><b>How the voice works. </b>For each step, the lesson plays your recording if there is one. If not, it uses the browser’s own voice, which exists for Sinhala in Microsoft Edge but not in most other browsers and phones. For a clear, correct voice every student hears, record each step in the teacher’s own voice: press Record, read the line, press Stop.</p>
      </div>
      <div className="admin-bar">
        <div className="field"><label htmlFor="vlang">Language</label>
          <select id="vlang" value={lang} onChange={(e) => { setLang(e.target.value); setRec(null); }}>{LANG.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select>
        </div>
        <span className={recorded === lesson.steps.length ? 'tag tag-ok' : 'tag tag-plain'}>{recorded} of {lesson.steps.length} steps recorded</span>
      </div>
      {lesson.steps.map((st, i) => {
        const key = `${lang}${i}`, text = drafts[key] ?? st.say[lang] ?? '', url = st.audio?.[lang], live = rec?.index === i;
        return (
          <div className="voice-step" key={key}>
            <span className="lesson-no">{String(i + 1).padStart(2, '0')}</span>
            <div>
              <label className="sr" htmlFor={`vt${i}`}>Words for step {i + 1}</label>
              <textarea id={`vt${i}`} lang={lang} value={text} onChange={(e) => setDrafts({ ...drafts, [key]: e.target.value })} />
              <div className="voice-tools">
                {drafts[key] !== undefined && drafts[key] !== st.say[lang] && <button type="button" className="btn btn-small" onClick={() => saveText(i)}>Save wording</button>}
                {live
                  ? <button type="button" className="btn btn-small rec live" onClick={stop}>Stop and save</button>
                  : <button type="button" className="btn btn-small rec" disabled={Boolean(rec)} onClick={() => start(i)}>{url ? 'Record again' : 'Record'}</button>}
                <label className="btn btn-line btn-small" style={{ cursor: 'pointer' }}>Upload audio<input type="file" accept="audio/*" className="sr" onChange={(e) => e.target.files[0] && upload(i, e.target.files[0], e.target.files[0].name)} /></label>
                {url && <audio src={url} controls preload="none" />}
                {url && <button type="button" className="btn btn-danger btn-small" onClick={() => run(() => api(`/admin/voice/${i}/audio/${lang}`, { method: 'DELETE' }), 'Recording removed')}>Remove</button>}
                {!url && <span className="muted" style={{ fontSize: '0.9rem' }}>No recording yet</span>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Messages({ run }) {
  const [list, setList] = useState(null);
  const load = () => api('/admin/messages').then(setList, () => setList([]));
  useEffect(() => { load(); }, []);
  if (!list) return <p className="loading">Loading messages…</p>;
  if (!list.length) return <div className="empty"><p className="lede">No messages yet. They appear here when someone sends the contact form.</p></div>;
  return (
    <div className="table-card"><div className="table-scroll"><table>
      <thead><tr><th>Received</th><th>From</th><th>Class</th><th>Message</th><th><span className="sr">Actions</span></th></tr></thead>
      <tbody>{list.map((m) => (
        <tr key={m.id}>
          <td>{new Date(m.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</td>
          <td><b>{m.name}</b><small><a href={`tel:${m.phone}`}>{m.phone}</a></small></td>
          <td>{m.program || 'Not chosen'}</td>
          <td>{m.message || <span className="muted">No message</span>}</td>
          <td className="num"><button className="btn btn-danger btn-small" onClick={() => window.confirm(`Delete the message from ${m.name}?`) && run(() => api(`/admin/messages/${m.id}`, { method: 'DELETE' }), 'Message deleted').then(load)}>Delete</button></td>
        </tr>
      ))}</tbody>
    </table></div></div>
  );
}

export default function Admin() {
  const navigate = useNavigate();
  const { reload } = useSite();
  const [tab, setTab] = useState('lessons');
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (!toast) return undefined; const id = setTimeout(() => setToast(''), 3200); return () => clearTimeout(id); }, [toast]);

  // Runs an admin action, then refreshes the site content.
  const run = async (work, done) => {
    setError('');
    try { await work(); await reload(); if (done) setToast(done); } catch (err) {
      if (err.status === 401) navigate('/admin/login', { replace: true }); else { setError(err.message); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    }
  };
  return (
    <section className="band">
      <div className="wrap">
        <div className="admin-head"><h1>Admin</h1><button className="btn btn-line" onClick={() => { auth.clear(); navigate('/admin/login'); }}>Sign out</button></div>
        <div className="tabs" role="tablist">
          {[['lessons', 'Lessons'], ['voice', 'Lesson voice'], ['profile', 'Profile'], ['messages', 'Messages']].map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setError(''); }}>{label}</button>)}
        </div>
        {error && <p className="alert" role="alert" style={{ marginBottom: '1rem' }}>{error}</p>}
        {tab === 'lessons' && <Lessons run={run} />}
        {tab === 'voice' && <Voice run={run} fail={setError} />}
        {tab === 'profile' && <Profile run={run} />}
        {tab === 'messages' && <Messages run={run} />}
      </div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </section>
  );
}
