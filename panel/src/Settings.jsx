import React, { useEffect, useState } from 'react';
import { sb } from './supabase.js';

const ALANLAR = [
  ['firma_adi', 'Firma adı', 'text'], ['telefon', 'Telefon', 'tel'], ['adres', 'Adres', 'text'], ['web', 'Web sitesi', 'text'],
  ['iban', 'IBAN', 'text'], ['iban_sahibi', 'IBAN hesap sahibi', 'text'],
];

export default function Settings() {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  const [yeni, setYeni] = useState('');
  const [pmsg, setPmsg] = useState('');

  useEffect(() => {
    sb.from('ayarlar').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error) setMsg('Ayarlar yüklenemedi: ' + error.message);
      setF(data || { id: 1 });
    });
  }, []);

  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  async function kaydet(e) {
    e.preventDefault();
    setMsg('Kaydediliyor…');
    const { id, updated_at, ...rest } = f;
    const { error } = await sb.from('ayarlar').upsert({ id: 1, ...rest });
    setMsg(error ? 'Kaydedilemedi: ' + error.message : 'Kaydedildi ✓');
  }

  async function sifre(e) {
    e.preventDefault();
    if (yeni.length < 8) { setPmsg('Şifre en az 8 karakter olmalı.'); return; }
    const { error } = await sb.auth.updateUser({ password: yeni });
    setPmsg(error ? 'Değiştirilemedi: ' + error.message : 'Şifre değiştirildi ✓'); if (!error) setYeni('');
  }

  if (!f) return <p className="muted center">Yükleniyor…</p>;

  return (
    <section>
      <h2 className="title">Ayarlar</h2>
      <form className="card" onSubmit={kaydet}>
        <h3>Firma ve ödeme bilgileri</h3>
        <p className="muted small">Bu bilgiler fiyat teklifi PDF’inde kullanılır.</p>
        {ALANLAR.map(([k, ad, t]) => (
          <label key={k}>{ad}<input type={t} value={f[k] ?? ''} onChange={(e) => set(k, e.target.value)} placeholder={k === 'iban' ? 'TR00 0000 0000 0000 0000 0000 00' : ''} /></label>
        ))}
        <h3>Teklif varsayılanları</h3>
        <label className="inline"><input type="checkbox" checked={!!f.varsayilan_kdv_aktif} onChange={(e) => set('varsayilan_kdv_aktif', e.target.checked)} /> KDV varsayılan olarak eklensin</label>
        <div className="grid2">
          <label>KDV oranı (%)<input type="number" step="0.01" value={f.varsayilan_kdv_orani ?? 20} onChange={(e) => set('varsayilan_kdv_orani', e.target.value)} /></label>
          <label>Geçerlilik (gün)<input type="number" value={f.varsayilan_gecerlilik_gun ?? 7} onChange={(e) => set('varsayilan_gecerlilik_gun', e.target.value)} /></label>
        </div>
        <label>Teslim süresi<input value={f.varsayilan_teslim_suresi ?? ''} onChange={(e) => set('varsayilan_teslim_suresi', e.target.value)} placeholder="Örn. 7-10 iş günü" /></label>
        <label>Ödeme koşulları<textarea rows="3" value={f.varsayilan_odeme_kosullari ?? ''} onChange={(e) => set('varsayilan_odeme_kosullari', e.target.value)} placeholder="Örn. %50 peşin, kalan teslimatta" /></label>
        <div className="row"><button className="btn gold">Kaydet</button><span className="muted small">{msg}</span></div>
      </form>

      <form className="card" onSubmit={sifre}>
        <h3>Şifre değiştir</h3>
        <label>Yeni şifre<input type="password" value={yeni} onChange={(e) => setYeni(e.target.value)} autoComplete="new-password" /></label>
        <div className="row"><button className="btn indigo">Şifreyi değiştir</button><span className="muted small">{pmsg}</span></div>
      </form>
    </section>
  );
}
