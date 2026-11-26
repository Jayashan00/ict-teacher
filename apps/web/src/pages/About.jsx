import { Link } from 'react-router-dom';
import { useSite } from '../lib.jsx';

export default function About() {
  const { site, t, tr } = useSite();
  const p = site.profile;
  return (
    <section className="band">
      <div className="wrap meet">
        <img src={p.aboutImage} alt={p.name} />
        <div>
          <span className="tag">{tr(p.role)}</span>
          <h1 style={{ margin: '0.6rem 0 1.2rem' }}>{p.name}</h1>
          <p className="lede">{tr(p.about)}</p>
          {p.quals.length > 0 && (<><h2 style={{ fontSize: '1.4rem', marginTop: '2rem' }}>{t('about.quals')}</h2><ul className="quals">{p.quals.map((q, i) => <li key={i}>{tr(q)}</li>)}</ul></>)}
          <div className="btn-row" style={{ marginTop: '2rem' }}>
            <Link className="btn btn-gold" to="/classes">{t('cta.classes')}</Link>
            <Link className="btn btn-line" to="/contact">{t('nav.contact')}</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
