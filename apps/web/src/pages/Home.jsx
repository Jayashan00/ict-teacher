import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Hero3D from '../components/Hero3D.jsx';
import ClassTree from '../components/ClassTree.jsx';
import CircuitBg from '../components/CircuitBg.jsx';
import LessonStage from '../components/LessonStage.jsx';
import { useSite } from '../lib.jsx';

const Icons = {
  notes: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7" /></svg>,
  tute: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" /></svg>,
  video: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.500v5l4.500-2.500z" fill="currentColor" /></svg>
};

// The talking greeting: an AI clip of the teacher in the visitor's language.
function Greeting({ clip, label, close }) {
  const [open, setOpen] = useState(false);
  const video = useRef(null);
  useEffect(() => { setOpen(false); }, [clip]);
  if (!clip) return null;
  return open ? (
    <div className="greeting">
      <video ref={video} src={clip} autoPlay playsInline controls onEnded={() => setOpen(false)} />
      <button className="btn btn-line btn-small" onClick={() => setOpen(false)}>{close}</button>
    </div>
  ) : (
    <button className="btn btn-line" onClick={() => setOpen(true)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.500v15l13-7.500z" /></svg>{label}
    </button>
  );
}

export default function Home() {
  const { site, lang, t, tr } = useSite();
  const p = site.profile;
  return (
    <>
      <section className="hero">
        <CircuitBg />
        <div className="wrap">
          <div className="hero-copy">
            <p className="hero-role"><span>{p.name}</span>{tr(p.role)}</p>
            <h1>{tr(p.headline)}</h1>
            <p className="lede">{tr(p.intro)}</p>
            <div className="btn-row" style={{ marginTop: '1.8rem' }}>
              <Link className="btn btn-gold" to="/classes">{t('cta.classes')}</Link>
              <Link className="btn btn-glass" to="/contact">{t('cta.join')}</Link>
              <Greeting clip={p.greetingClips?.[lang]} label={t('cta.greeting')} close={t('cta.close')} />
            </div>
          </div>
          <Hero3D image={p.heroImage} depth={p.depthImage} alt={p.name} />
        </div>
        <nav className="wrap rail" aria-label={t('home.choose')}>
          <span>{t('home.choose')}</span>
          {site.programs.map((g) => (
            <Link key={g.id} to={`/classes/${g.id}`} className={g.group === 'ol' ? 'rail-grade' : 'rail-batch'}>{g.group === 'ol' ? g.grade : tr(g.title)}</Link>
          ))}
        </nav>
      </section>

      <section className="band band-stage">
        <div className="wrap">
          <div className="section-head"><div><h2>{t('stage.title')}</h2><p className="lede">{t('stage.lede')}</p></div></div>
          <LessonStage />
        </div>
      </section>

      <section className="band band-tint">
        <div className="wrap">
          <div className="section-head"><h2>{t('home.choose')}</h2></div>
          <ClassTree />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="section-head"><h2>{t('home.get')}</h2></div>
          <div className="features">
            {['notes', 'tute', 'video'].map((k) => (
              <div className="feature" key={k}><i>{Icons[k]}</i><h3>{t(`f.${k}`)}</h3><p>{t(`f.${k}Text`)}</p></div>
            ))}
          </div>
        </div>
      </section>

      <section className="band band-tint">
        <div className="wrap meet">
          <img src={p.aboutImage} alt={p.name} loading="lazy" />
          <div>
            <h2>{t('home.meet')}</h2>
            <p className="lede" style={{ margin: '1rem 0 1.6rem' }}>{tr(p.about)}</p>
            <Link className="text-link" to="/about">{t('home.more')}</Link>
          </div>
        </div>
      </section>

      <section className="wrap" style={{ marginTop: 'clamp(3rem, 6vw, 5rem)' }}>
        <div className="cta">
          <div><h2>{t('home.ready')}</h2><p>{t('home.readyText')}</p></div>
          <Link className="btn btn-gold" to="/contact">{t('cta.join')}</Link>
        </div>
      </section>
    </>
  );
}
