import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useSite, youtubeEmbed } from '../lib.jsx';

export default function Program() {
  const { id } = useParams();
  const { site, t, tr } = useSite();
  const [playing, setPlaying] = useState(null);
  const program = site.programs.find((p) => p.id === id);
  if (!program) return <section className="band"><div className="wrap"><h1>{t('notfound')}</h1><p style={{ marginTop: '1.5rem' }}><Link className="btn" to="/classes">{t('classes.back')}</Link></p></div></section>;

  return (
    <section className="band">
      <div className="wrap">
        <Link className="crumb" to="/classes">{t('classes.back')}</Link>
        <div className="section-head">
          <div><span className="tag">{t(program.group)}</span><h1 style={{ marginTop: '0.6rem' }}>{tr(program.title)}</h1></div>
          <Link className="btn" to={`/contact?class=${program.id}`}>{t('cta.join')}</Link>
        </div>
        {program.lessons.length === 0 && <div className="empty"><p className="lede">{t('lessons.none')}</p></div>}
        <ol className="lesson-list">
          {program.lessons.map((l, i) => {
            const embed = youtubeEmbed(l.videoUrl);
            const open = playing === l.id;
            return (
              <li key={l.id} className="lesson">
                <span className="lesson-no">{String(i + 1).padStart(2, '0')}</span>
                <h2>{tr(l.title)}</h2>
                <div className="lesson-links">
                  {l.notesUrl ? <a className="res" href={l.notesUrl} target="_blank" rel="noreferrer">{t('lesson.notes')}</a> : <span className="res off">{t('lesson.notes')}</span>}
                  {l.tuteUrl ? <a className="res" href={l.tuteUrl} target="_blank" rel="noreferrer">{t('lesson.tute')}</a> : <span className="res off">{t('lesson.tute')}</span>}
                  {l.videoUrl
                    ? (embed || l.videoUrl.startsWith('/uploads/')
                      ? <button className="res res-video" aria-expanded={open} onClick={() => setPlaying(open ? null : l.id)}>{open ? t('lesson.hide') : t('lesson.video')}</button>
                      : <a className="res res-video" href={l.videoUrl} target="_blank" rel="noreferrer">{t('lesson.video')}</a>)
                    : <span className="res off">{t('lesson.video')}</span>}
                </div>
                {!l.notesUrl && !l.tuteUrl && !l.videoUrl && <small className="lesson-soon">{t('lesson.soon')}</small>}
                {open && (
                  <div className="lesson-video">
                    {embed ? <iframe src={embed} title={tr(l.title)} allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen /> : <video src={l.videoUrl} controls autoPlay playsInline />}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
