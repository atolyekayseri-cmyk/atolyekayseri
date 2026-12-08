import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { sb, BUCKET } from './supabase.js';
import { DURUMLAR, waNumber, zaman, tamTarih } from './util.js';

const FILTRELER = [['hepsi', 'Tümü'], ['yeni', 'Yeni'], ['teklif_verildi', 'Teklif verildi'], ['onaylandi', 'Onaylandı'], ['iptal', 'İptal']];

export default function Requests({ tick, onChange, onQuote }) {
  const [rows, setRows] = useState(null);
  const [filtre, setFiltre] = useState('hepsi');
  const [ara, setAra] = useState('');
  const [secili, setSecili] = useState(null);
  const [hata, setHata] = useState('');

  const yukle = useCallback(async () => {
    const { data, error } = await sb.from('talepler').select('*').order('created_at', { ascending: false });
    if (error) { setHata('Talepler yüklenemedi: ' + error.message); return; }
    setHata(''); setRows(data);
  }, []);

  useEffect(() => { yukle(); }, [tick, yukle]);

  // Geri tuşu detayı kapatsın
  useEffect(() => {
    const pop = () => setSecili(null);
    window.addEventListener('popstate', pop);
    return () => window.removeEventListener('popstate', pop);
  }, []);

  const ac = async (r) => {
    history.pushState({ d: r.id }, '');
    setSecili(r.id);
    if (!r.okundu) {
      await sb.from('talepler').update({ okundu: true }).eq('id', r.id);
      setRows((x) => x.map((y) => (y.id === r.id ? { ...y, okundu: true } : y)));
      onChange?.();
    }
  };
  const kapat = () => { if (history.state?.d) history.back(); else setSecili(null); };

  const gorunen = useMemo(() => {
    if (!rows) return [];
    const q = ara.trim().toLowerCase();
    return rows.filter((r) => (filtre === 'hepsi' || r.durum === filtre) &&
      (!q || [r.ad, r.telefon, r.urun_turu, r.islem].some((v) => String(v || '').toLowerCase().includes(q))));
  }, [rows, filtre, ara]);

  const sayim = (d) => (rows || []).filter((r) => r.durum === d).length;

  if (secili) {
    const r = rows?.find((x) => x.id === secili);
    if (r) return <Detail r={r} onQuote={onQuote} onBack={kapat} onSaved={(n) => setRows((x) => x.map((y) => (y.id === n.id ? n : y)))} onDeleted={() => { setRows((x) => x.filter((y) => y.id !== r.id)); kapat(); onChange?.(); }} />;
  }

  return (
    <section>
      <h2 className="title">Talepler</h2>
      <input className="search" placeholder="Ad, telefon veya ürün ara…" value={ara} onChange={(e) => setAra(e.target.value)} />
      <div className="chips">
        {FILTRELER.map(([k, ad]) => (
          <button key={k} className={filtre === k ? 'on' : ''} onClick={() => setFiltre(k)}>
            {ad}{k !== 'hepsi' && sayim(k) > 0 ? <i>{sayim(k)}</i> : null}
          </button>
        ))}
      </div>
      {hata && <div className="err">{hata}</div>}
      {rows === null && !hata && <p className="muted center">Yükleniyor…</p>}
      {rows && gorunen.length === 0 && <p className="muted center">Gösterilecek talep yok.</p>}
      <ul className="list">
        {gorunen.map((r) => (
          <li key={r.id}>
            <button className={'item' + (r.okundu ? '' : ' unread')} onClick={() => ac(r)}>
              <div className="item__top">
                <b>{!r.okundu && <span className="udot" />}{r.ad}</b>
                <span className="muted small">{zaman(r.created_at)}</span>
              </div>
              <div className="item__mid">{[r.urun_turu, r.islem].filter(Boolean).join(' · ') || 'Detay belirtilmemiş'}</div>
              <div className="item__bot">
                <span className={'pill ' + DURUMLAR[r.durum]?.renk}>{DURUMLAR[r.durum]?.ad}</span>
                {r.fotograflar?.length > 0 && <span className="muted small">📷 {r.fotograflar.length}</span>}
                <span className="muted small">{r.telefon}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Detail({ r, onBack, onSaved, onDeleted, onQuote }) {
  const [fotolar, setFotolar] = useState([]);
  const [buyuk, setBuyuk] = useState(null);
  const [not, setNot] = useState(r.ic_not || '');
  const [kayit, setKayit] = useState('');

  useEffect(() => {
    let iptal = false;
    (async () => {
      if (!r.fotograflar?.length) { setFotolar([]); return; }
      const { data } = await sb.storage.from(BUCKET).createSignedUrls(r.fotograflar, 3600);
      if (!iptal) setFotolar((data || []).filter((d) => d.signedUrl).map((d) => d.signedUrl));
    })();
    return () => { iptal = true; };
  }, [r.id, r.fotograflar]);

  async function durum(d) {
    const { data } = await sb.from('talepler').update({ durum: d }).eq('id', r.id).select().single();
    if (data) onSaved(data);
  }
  async function notKaydet() {
    setKayit('Kaydediliyor…');
    const { data, error } = await sb.from('talepler').update({ ic_not: not }).eq('id', r.id).select().single();
    if (error) setKayit('Kaydedilemedi'); else { onSaved(data); setKayit('Kaydedildi ✓'); setTimeout(() => setKayit(''), 2000); }
  }
  async function sil() {
    if (!confirm(`${r.ad} talebi ve fotoğrafları kalıcı olarak silinsin mi?`)) return;
    if (r.fotograflar?.length) await sb.storage.from(BUCKET).remove(r.fotograflar);
    const { error } = await sb.from('talepler').delete().eq('id', r.id);
    if (error) alert('Silinemedi: ' + error.message); else onDeleted();
  }

  const wa = `https://wa.me/${waNumber(r.telefon)}?text=${encodeURIComponent(`Merhaba ${r.ad}, Atölye Döşeme'den yazıyoruz. Teklif talebiniz için dönüş yapıyoruz.`)}`;
  const satir = (k, v) => v ? <div className="kv"><span>{k}</span><b>{v}</b></div> : null;

  return (
    <section className="detail">
      <button className="back" onClick={onBack}>← Talepler</button>
      <div className="card">
        <div className="item__top">
          <h2 className="name">{r.ad}</h2>
          <span className={'pill ' + DURUMLAR[r.durum]?.renk}>{DURUMLAR[r.durum]?.ad}</span>
        </div>
        <p className="muted small">{tamTarih(r.created_at)}</p>
        <div className="actions">
          <a className="btn gold" href={`tel:${r.telefon}`}>📞 Ara</a>
          <a className="btn green" href={wa} target="_blank" rel="noopener">WhatsApp</a>
        </div>
        <button className="btn indigo" onClick={() => onQuote?.(r)}>📄 Teklif hazırla</button>
        <div className="kvs">
          {satir('Telefon', r.telefon)}{satir('Ürün', r.urun_turu)}{satir('İşlem', r.islem)}
          {satir('Ölçüler', r.olculer)}{satir('Model / kumaş', r.model_istegi)}{satir('Açıklama', r.aciklama)}
        </div>
      </div>

      {r.fotograflar?.length > 0 && (
        <div className="card">
          <h3>Fotoğraflar ({r.fotograflar.length})</h3>
          <div className="photos">
            {fotolar.map((u, i) => <button key={i} onClick={() => setBuyuk(u)}><img src={u} alt={`Fotoğraf ${i + 1}`} loading="lazy" /></button>)}
            {fotolar.length === 0 && <p className="muted small">Yükleniyor…</p>}
          </div>
        </div>
      )}

      <div className="card">
        <h3>Durum</h3>
        <div className="chips wrap">
          {Object.entries(DURUMLAR).map(([k, v]) => <button key={k} className={r.durum === k ? 'on' : ''} onClick={() => durum(k)}>{v.ad}</button>)}
        </div>
      </div>

      <div className="card">
        <h3>İç not <span className="muted small">(müşteri görmez)</span></h3>
        <textarea rows="4" value={not} onChange={(e) => setNot(e.target.value)} placeholder="Keşif notu, kumaş kararı, hatırlatma…" />
        <div className="row">
          <button className="btn indigo" onClick={notKaydet}>Notu kaydet</button>
          <span className="muted small">{kayit}</span>
        </div>
      </div>

      <button className="danger" onClick={sil}>Talebi sil</button>

      {buyuk && (
        <div className="lightbox" onClick={() => setBuyuk(null)}>
          <img src={buyuk} alt="" />
          <button aria-label="Kapat">×</button>
        </div>
      )}
    </section>
  );
}
