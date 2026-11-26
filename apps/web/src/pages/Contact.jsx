import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, useSite } from '../lib.jsx';

export default function Contact() {
  const { site, t, tr } = useSite();
  const [params] = useSearchParams();
  const p = site.profile;
  const [f, setF] = useState({ name: '', phone: '', programId: params.get('class') || '', message: '' });
  const [status, setStatus] = useState({ busy: false, error: '', done: false });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setStatus({ busy: true, error: '', done: false });
    try {
      await api('/messages', { method: 'POST', body: f });
      setStatus({ busy: false, error: '', done: true });
    } catch (err) {
      setStatus({ busy: false, error: err.code === 'name' ? t('err.name') : err.code === 'phone' ? t('err.phone') : t('err.server'), done: false });
    }
  }

  return (
    <section className="band">
      <div className="wrap">
        <div className="section-head"><div><h1>{t('contact.title')}</h1><p className="lede">{t('contact.lede')}</p></div></div>
        <div className="contact">
          <div className="form-card">
            {status.done ? (
              <div className="success" role="status">
                <div className="tick"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg></div>
                <h2>{t('form.sent')}</h2><p className="lede" style={{ marginTop: '0.8rem' }}>{t('form.sentText')}</p>
              </div>
            ) : (
              <form className="form-grid" onSubmit={submit} noValidate>
                <div className="field"><label htmlFor="cn">{t('form.name')}</label><input id="cn" value={f.name} onChange={set('name')} autoComplete="name" /></div>
                <div className="field"><label htmlFor="cp">{t('form.phone')}</label><input id="cp" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" placeholder="07X XXX XXXX" /></div>
                <div className="field full"><label htmlFor="cc">{t('form.class')}</label>
                  <select id="cc" value={f.programId} onChange={set('programId')}>
                    <option value="">{t('form.any')}</option>
                    {site.programs.map((g) => <option key={g.id} value={g.id}>{t(g.group)}: {tr(g.title)}</option>)}
                  </select>
                </div>
                <div className="field full"><label htmlFor="cm">{t('form.message')}</label><textarea id="cm" value={f.message} onChange={set('message')} /></div>
                {status.error && <p className="alert full" role="alert">{status.error}</p>}
                <div className="full"><button className="btn" disabled={status.busy}>{status.busy ? t('form.sending') : t('form.send')}</button></div>
              </form>
            )}
          </div>
          <dl className="contact-list">
            <div><dt>{t('contact.phone')}</dt><dd><a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a></dd></div>
            <div><dt>{t('contact.email')}</dt><dd><a href={`mailto:${p.email}`}>{p.email}</a></dd></div>
            <div><dt>{t('contact.where')}</dt><dd>{tr(p.address)}</dd></div>
            <div><dt>{t('contact.hours')}</dt><dd>{tr(p.hours)}</dd></div>
            {p.whatsapp && <a className="btn btn-gold" href={`https://wa.me/${p.whatsapp}`} target="_blank" rel="noreferrer">{t('contact.whatsapp')}</a>}
          </dl>
        </div>
      </div>
    </section>
  );
}
