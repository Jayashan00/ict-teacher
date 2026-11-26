import { useEffect, useMemo, useRef, useState } from 'react';
import { Classroom } from '../three/classroom.js';
import { LESSON, withVoice } from '../three/lesson.js';
import { useSite } from '../lib.jsx';

const DEFAULT_MODEL = '/models/teacher-default.glb';
const Icon = {
  play: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15l13-7.500z" /></svg>,
  pause: <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 4.500h4.500v15H6zM13.500 4.500H18v15h-4.500z" /></svg>,
  restart: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.600-5.900M4 4v5h5" /></svg>,
  sound: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9a4.500 4.500 0 0 1 0 6M18.500 6.500a8 8 0 0 1 0 11" /></svg>,
  mute: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5" /></svg>
};

// The 3D classroom with its controls and captions.
export default function LessonStage({ autoplay = true }) {
  const { site, lang, t } = useSite();
  const box = useRef(null);
  const engine = useRef(null);
  const [state, setState] = useState({ playing: false, done: false, step: 0, total: LESSON.steps.length, caption: '', ready: false });
  const [sound, setSound] = useState(false);
  const [started, setStarted] = useState(false);
  const [failed, setFailed] = useState(false);
  const modelUrl = site.profile.avatarUrl || DEFAULT_MODEL;
  const lesson = useMemo(() => withVoice(site.voice), [site.voice]);

  useEffect(() => {
    let e;
    try {
      e = new Classroom(box.current, { lesson, lang, sound: false, modelUrl, isDefaultModel: !site.profile.avatarUrl, onState: setState });
    } catch { setFailed(true); return undefined; }
    engine.current = e;
    setStarted(false); setSound(false);
    if (autoplay && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { e.play(); setStarted(true); }
    return () => { e.dispose(); engine.current = null; };
  }, [modelUrl, autoplay, lesson]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { engine.current?.setLang(lang); }, [lang]);

  const toggle = () => { const e = engine.current; if (!e) return; setStarted(true); if (state.playing) e.pause(); else e.play(); };
  const toggleSound = () => { engine.current?.setSound(!sound); setSound(!sound); };

  return (
    <div className="stage">
      <div className="stage-screen" ref={box}>
        {failed && <p className="stage-note">{t('stage.unsupported')}</p>}
        {!failed && !started && <button className="stage-big" onClick={toggle} aria-label={t('stage.play')}><span>{Icon.play}</span></button>}
        {!failed && started && !sound && <button className="stage-sound" onClick={toggleSound}>{Icon.sound}{t('stage.withSound')}</button>}
        {!failed && started && state.caption && <p className="stage-caption" aria-live="polite">{state.caption}</p>}
      </div>
      {!failed && (
        <div className="stage-bar">
          <button className="icon-btn primary" onClick={toggle}>{state.playing ? Icon.pause : Icon.play}<b>{state.playing ? t('stage.pause') : state.done ? t('stage.again') : t('stage.play')}</b></button>
          <button className="icon-btn" onClick={() => { setStarted(true); engine.current?.restart(); }}>{Icon.restart}<b>{t('stage.restart')}</b></button>
          <div className="progress" aria-hidden="true">{Array.from({ length: state.total }, (_, i) => <i key={i} className={state.done || (started && i <= state.step) ? 'on' : ''} />)}</div>
          <button className="icon-btn" onClick={toggleSound} aria-pressed={sound}>{sound ? Icon.sound : Icon.mute}<b>{sound ? t('stage.voiceOn') : t('stage.voiceOff')}</b></button>
        </div>
      )}
    </div>
  );
}
