import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, auth } from '../lib.jsx';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [f, setF] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ busy: false, error: '' });
  if (auth.token) return <Navigate to="/admin" replace />;

  async function submit(e) {
    e.preventDefault();
    setStatus({ busy: true, error: '' });
    try {
      const { token } = await api('/auth/login', { method: 'POST', body: f });
      auth.set(token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setStatus({ busy: false, error: err.message });
    }
  }
  return (
    <section className="band">
      <div className="wrap login">
        <h1 style={{ fontSize: '2.4rem' }}>Admin sign-in</h1>
        <p className="lede" style={{ margin: '0.8rem 0 1.6rem' }}>Manage lessons, your profile and messages.</p>
        <form className="form-card" onSubmit={submit} style={{ display: 'grid', gap: '1rem' }}>
          <div className="field"><label htmlFor="em">Email</label><input id="em" type="email" autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
          <div className="field"><label htmlFor="pw">Password</label><input id="pw" type="password" autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
          {status.error && <p className="alert" role="alert">{status.error}</p>}
          <button className="btn" disabled={status.busy}>{status.busy ? 'Signing in…' : 'Sign in'}</button>
          {import.meta.env.DEV && <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>Local sign-in: admin@example.lk with password ict-admin, unless you changed them in apps/api/.env.</p>}
        </form>
      </div>
    </section>
  );
}
