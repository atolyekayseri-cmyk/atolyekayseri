import React, { useEffect, useState } from 'react';
import { sb } from './supabase.js';
import { waNumber, zaman } from './util.js';
import { hesapla, pdfUret, para } from './pdf.js';

const TDURUM = { taslak: 'Taslak', gonderildi: 'Gönderildi', onaylandi: 'Onaylandı', reddedildi: 'Reddedildi' };
const TRENK = { taslak: 'gray', gonderildi: 'blue', onaylandi: 'green', reddedildi: 'gold' };

export default function Quotes({ start, onStarted }) {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null); // null = liste, nesne = düzenleyici
  const [ayar, setAyar] = useState(null);

  const yukle = async () => {
    const { data } = await sb.from('teklifler').select('*').order('created_at', { ascending: false });
    setRows(data || []);
  };

  useEffect(() => {
    yukle();
    sb.from('ayarlar').select('*').eq('id', 1).maybeSingle().then(({ data }) => setAyar(data || {}));
  }, []);

  // Talep detayından "Teklif hazırla" ile gelindiyse yeni teklif aç
  useEffect(() => {
    if (start && ayar) { setEdit(yeniTeklif(start, ayar)); onStarted?.(); }
  }, [start, ayar]); // eslint-disable-line

  if (edit && ayar) return <Builder t={edit} ayar={ayar} onClose={() => { setEdit(null); yukle(); }} />;

  return (
    <section>
      <div className="row between">
        <h2 className="title">Teklifler</h2>
        <button className="btn gold sm" onClick={() => ayar && setEdit(yeniTeklif(null, ayar))}>+ Yeni teklif</button>
      </div>
      {rows === null && <p className="muted center">Yükleniyor…</p>}
      {rows && rows.length === 0 && <p className="muted center">Henüz teklif yok. Bir talebi açıp “Teklif hazırla”ya basın.</p>}
      <ul className="list">
        {(rows || []).map((r) => (
          <li key={r.id}>
            <button className="item" onClick={() => setEdit(r)}>
              <div className="item__top"><b>{r.musteri_ad}</b><span className="muted small">{zaman(r.created_at)}</span></div>
              <div className="item__mid">{r.teklif_no} · <b>{para(r.genel_toplam)}</b></div>
              <div className="item__bot"><span className={'pill ' + TRENK[r.durum]}>{TDURUM[r.durum]}</span></div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function yeniTeklif(talep, a) {
  const aciklama = talep ? [talep.urun_turu, talep.islem].filter(Boolean).join(' - ') : '';
  return {
    id: null, talep_id: talep?.id || null, teklif_no: null,
    musteri_ad: talep?.ad || '', musteri_telefon: talep?.telefon || '',
    kalemler: [{ aciklama, adet: 1, birim_fiyat: '' }],
    kdv_aktif: a.varsayilan_kdv_aktif ?? true, kdv_orani: a.varsayilan_kdv_orani ?? 20,
    gecerlilik_gun: a.varsayilan_gecerlilik_gun ?? 7, teslim_suresi: a.varsayilan_teslim_suresi || '',
    odeme_kosullari: a.varsayilan_odeme_kosullari || '', notlar: '', durum: 'taslak',
  };
}

function Builder({ t: ilk, ayar, onClose }) {
  const [t, setT] = useState(ilk);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const set = (k, v) => setT((x) => ({ ...x, [k]: v }));
  const kalem = (i, k, v) => setT((x) => ({ ...x, kalemler: x.kalemler.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));
  const tp = hesapla(t.kalemler, t.kdv_aktif, t.kdv_orani);

  async function kaydet(durum) {
    const gecerli = t.kalemler.filter((k) => k.aciklama?.trim());
    if (!t.musteri_ad.trim()) throw new Error('Müşteri adı gerekli.');
    if (!gecerli.length) throw new Error('En az bir kalem girin.');
    const kayit = {
      talep_id: t.talep_id, musteri_ad: t.musteri_ad.trim(), musteri_telefon: t.musteri_telefon || null,
      kalemler: gecerli.map((k) => ({ aciklama: k.aciklama.trim(), adet: Number(k.adet) || 1, birim_fiyat: Number(String(k.birim_fiyat).replace(',', '.')) || 0 })),
      kdv_aktif: t.kdv_aktif, kdv_orani: Number(t.kdv_orani) || 0,
      ara_toplam: tp.ara, kdv_tutari: tp.kdv, genel_toplam: tp.genel,
      gecerlilik_gun: Number(t.gecerlilik_gun) || 7, teslim_suresi: t.teslim_suresi || null,
      odeme_kosullari: t.odeme_kosullari || null, notlar: t.notlar || null, durum: durum || t.durum,
    };
    const q = t.id ? sb.from('teklifler').update(kayit).eq('id', t.id) : sb.from('teklifler').insert(kayit);
    const { data, error } = await q.select().single();
    if (error) throw new Error(error.message);
    setT(data);
    return data;
  }

  async function sadeceKaydet() {
    setBusy('kayit'); setMsg('');
    try { await kaydet(); setMsg('Kaydedildi ✓'); } catch (e) { setMsg(e.message); }
    setBusy('');
  }

  async function paylas() {
    setBusy('pdf'); setMsg('');
    try {
      const kayit = await kaydet(t.durum === 'taslak' ? 'gonderildi' : t.durum);
      const blob = await pdfUret(kayit, ayar);
      const ad = `Teklif ${kayit.teklif_no}.pdf`;
      const file = new File([blob], ad, { type: 'application/pdf' });
      const metin = `Merhaba ${kayit.musteri_ad}, Atölye Döşeme fiyat teklifiniz ektedir (${kayit.teklif_no}). Genel toplam: ${para(kayit.genel_toplam)}. Teklif ${kayit.gecerlilik_gun} gün geçerlidir.`;
      if (kayit.talep_id) await sb.from('talepler').update({ durum: 'teklif_verildi' }).eq('id', kayit.talep_id).eq('durum', 'yeni');
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], text: metin, title: ad }); setMsg('Paylaşıldı ✓'); }
        catch (e) { if (e.name !== 'AbortError') throw e; }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = ad; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        const no = waNumber(kayit.musteri_telefon);
        window.open(`https://wa.me/${no}?text=${encodeURIComponent(metin)}`, '_blank', 'noopener');
        setMsg('PDF indirildi. WhatsApp açıldı, indirilen dosyayı sohbete ekleyin.');
      }
    } catch (e) { setMsg(e.message || 'Bir hata oluştu.'); }
    setBusy('');
  }

  async function indir() {
    setBusy('pdf'); setMsg('');
    try {
      const kayit = await kaydet();
      const blob = await pdfUret(kayit, ayar);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = `Teklif ${kayit.teklif_no}.pdf`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (e) { setMsg(e.message); }
    setBusy('');
  }

  async function sil() {
    if (!t.id || !confirm('Bu teklif silinsin mi?')) return;
    const { error } = await sb.from('teklifler').delete().eq('id', t.id);
    if (error) setMsg(error.message); else onClose();
  }

  return (
    <section className="detail">
      <button className="back" onClick={onClose}>← Teklifler</button>
      <div className="card">
        <h2 className="name">{t.teklif_no || 'Yeni teklif'}</h2>
        <label>Müşteri adı<input value={t.musteri_ad} onChange={(e) => set('musteri_ad', e.target.value)} /></label>
        <label>Müşteri telefonu<input type="tel" value={t.musteri_telefon || ''} onChange={(e) => set('musteri_telefon', e.target.value)} /></label>
      </div>

      <div className="card">
        <h3>Kalemler</h3>
        {t.kalemler.map((k, i) => (
          <div className="kalem" key={i}>
            <textarea rows="2" placeholder="Hizmet / ürün açıklaması" value={k.aciklama} onChange={(e) => kalem(i, 'aciklama', e.target.value)} />
            <div className="grid3">
              <label>Adet<input type="number" min="1" inputMode="decimal" value={k.adet} onChange={(e) => kalem(i, 'adet', e.target.value)} /></label>
              <label>Birim fiyat (₺)<input inputMode="decimal" value={k.birim_fiyat} onChange={(e) => kalem(i, 'birim_fiyat', e.target.value)} placeholder="0" /></label>
              <button type="button" className="x" onClick={() => set('kalemler', t.kalemler.filter((_, j) => j !== i))} disabled={t.kalemler.length === 1} aria-label="Kalemi sil">🗑</button>
            </div>
          </div>
        ))}
        <button type="button" className="btn outline" onClick={() => set('kalemler', [...t.kalemler, { aciklama: '', adet: 1, birim_fiyat: '' }])}>+ Kalem ekle</button>
      </div>

      <div className="card">
        <label className="inline switch"><input type="checkbox" checked={t.kdv_aktif} onChange={(e) => set('kdv_aktif', e.target.checked)} /> KDV eklensin</label>
        {t.kdv_aktif && <label>KDV oranı (%)<input type="number" step="0.01" value={t.kdv_orani} onChange={(e) => set('kdv_orani', e.target.value)} /></label>}
        <div className="sum">
          <div><span>Ara toplam</span><b>{para(tp.ara)}</b></div>
          {t.kdv_aktif && <div><span>KDV (%{Number(t.kdv_orani) || 0})</span><b>{para(tp.kdv)}</b></div>}
          <div className="big"><span>Genel toplam</span><b>{para(tp.genel)}</b></div>
        </div>
      </div>

      <div className="card">
        <div className="grid2">
          <label>Geçerlilik (gün)<input type="number" value={t.gecerlilik_gun} onChange={(e) => set('gecerlilik_gun', e.target.value)} /></label>
          <label>Teslim süresi<input value={t.teslim_suresi || ''} onChange={(e) => set('teslim_suresi', e.target.value)} placeholder="7-10 iş günü" /></label>
        </div>
        <label>Ödeme koşulları<textarea rows="2" value={t.odeme_kosullari || ''} onChange={(e) => set('odeme_kosullari', e.target.value)} /></label>
        <label>Notlar (PDF’te görünür)<textarea rows="2" value={t.notlar || ''} onChange={(e) => set('notlar', e.target.value)} /></label>
        {t.id && (
          <label>Teklif durumu
            <select value={t.durum} onChange={(e) => set('durum', e.target.value)}>
              {Object.entries(TDURUM).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
        )}
        {!ayar.iban && <div className="err">IBAN girilmemiş. Ayarlar’dan eklerseniz PDF’te görünür.</div>}
      </div>

      {msg && <div className="info-msg">{msg}</div>}
      <div className="stickybar">
        <button className="btn indigo" onClick={sadeceKaydet} disabled={!!busy}>Kaydet</button>
        <button className="btn outline" onClick={indir} disabled={!!busy}>PDF indir</button>
        <button className="btn green" onClick={paylas} disabled={!!busy}>{busy === 'pdf' ? 'Hazırlanıyor…' : 'PDF + WhatsApp'}</button>
      </div>
      {t.id && <button className="danger" onClick={sil}>Teklifi sil</button>}
    </section>
  );
}
