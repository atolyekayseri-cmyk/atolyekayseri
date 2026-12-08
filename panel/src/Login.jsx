import React, { useState } from 'react';
import { sb, EMAIL_DOMAIN } from './supabase.js';

export default function Login() {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setBusy(true);
    const u = user.trim().toLowerCase();
    const email = u.includes('@') ? u : u + EMAIL_DOMAIN;
    const { error } = await sb.auth.signInWithPassword({ email, password: pass });
    setBusy(false);
    if (error) setErr('Kullanıcı adı veya şifre hatalı.');
  }

  return (
    <div className="login">
      <form className="card login__card" onSubmit={submit}>
        <img src="/yonetim/icon-192.png" alt="" width="72" height="72" className="login__logo" />
        <h1>Yönetim Paneli</h1>
        <p className="muted">Atölye Döşeme</p>
        <label>Kullanıcı adı
          <input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" autoCapitalize="none" required />
        </label>
        <label>Şifre
          <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" required />
        </label>
        {err && <div className="err">{err}</div>}
        <button className="btn gold" disabled={busy}>{busy ? 'Giriş yapılıyor…' : 'Giriş yap'}</button>
      </form>
    </div>
  );
}
