import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { LANGS } from '../i18n.js';
import { useSite } from '../lib.jsx';

export function Mark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      <rect width="48" height="48" rx="13" fill="#F0B23A" />
      <path d="M19 16l-9 8 9 8M29 16l9 8-9 8" fill="none" stroke="#0B1330" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="24" r="3.500" fill="#0B1330" />
    </svg>
  );
}

function LangSwitch() {
  const { lang, setLang, t } = useSite();
  return (
    <div className="lang" role="group" aria-label={t('nav.language')}>
      {LANGS.map((l) => <button key={l.code} lang={l.code} aria-pressed={lang === l.code} title={l.label} onClick={() => setLang(l.code)}>{l.short}</button>)}
    </div>
  );
}

export default function Layout() {
  const { site, error, t, tr } = useSite();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => { setOpen(false); window.scrollTo(0, 0); }, [pathname]);
  const p = site?.profile;
  useEffect(() => { if (p) document.title = `${p.name} | ${p.brand}`; }, [p]);

  const logo = (
    <Link className="logo" to="/">
      <Mark />
      <span><b>{p?.brand || 'ICT'}</b>{p && <small>{p.name}</small>}</span>
    </Link>
  );
  return (
    <>
      <header className="site-head">
        <div className="wrap">
          {logo}
          <LangSwitch />
          <button className="menu-btn" aria-expanded={open} aria-controls="nav" onClick={() => setOpen(!open)}>{t('nav.menu')}</button>
          <nav id="nav" className={open ? 'nav open' : 'nav'}>
            <NavLink to="/" end>{t('nav.home')}</NavLink>
            <NavLink to="/classes">{t('nav.classes')}</NavLink>
            <NavLink to="/about">{t('nav.about')}</NavLink>
            <NavLink to="/contact">{t('nav.contact')}</NavLink>
          </nav>
        </div>
      </header>
      <main id="main">
        {site ? <Outlet /> : <p className="loading" role={error ? 'alert' : undefined}>{error ? t('load.fail') : t('loading')}</p>}
      </main>
      {p && (
        <footer className="site-foot">
          <div className="wrap">
            <div>{logo}<p style={{ marginTop: '0.8rem' }}>{t('foot.line')}</p></div>
            <div>
              <h2>{t('foot.visit')}</h2>
              <ul>
                <li><Link to="/classes">{t('nav.classes')}</Link></li>
                <li><Link to="/about">{t('nav.about')}</Link></li>
                <li><Link to="/contact">{t('nav.contact')}</Link></li>
                <li><Link to="/admin">{t('foot.admin')}</Link></li>
              </ul>
            </div>
            <div>
              <h2>{t('nav.contact')}</h2>
              <ul>
                <li><a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a></li>
                <li><a href={`mailto:${p.email}`}>{p.email}</a></li>
                <li>{tr(p.hours)}</li>
              </ul>
            </div>
            <p className="fine">© {new Date().getFullYear()} {p.name}</p>
          </div>
        </footer>
      )}
    </>
  );
}
