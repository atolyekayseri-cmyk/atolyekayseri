// Teklif PDF'i: HTML şablonu tarayıcıda çizilir (Türkçe karakterler sorunsuz), sonra A4 PDF'e dönüştürülür.
export const para = (n) => Number(n || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nl = (s) => esc(s).replace(/\n/g, '<br>');

export function hesapla(kalemler, kdvAktif, kdvOrani) {
  const ara = kalemler.reduce((t, k) => t + (Number(k.adet) || 0) * (Number(k.birim_fiyat) || 0), 0);
  const kdv = kdvAktif ? ara * (Number(kdvOrani) || 0) / 100 : 0;
  const r = (x) => Math.round(x * 100) / 100;
  return { ara: r(ara), kdv: r(kdv), genel: r(ara + kdv) };
}

function sablon(t, a) {
  const tarih = new Date(t.created_at || Date.now());
  const gecerli = new Date(tarih.getTime() + (Number(t.gecerlilik_gun) || 7) * 86400000);
  const f = (d) => d.toLocaleDateString('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' });
  const satirlar = (t.kalemler || []).filter((k) => k.aciklama).map((k, i) => `
    <tr><td class="c">${i + 1}</td><td>${nl(k.aciklama)}</td><td class="c">${esc(k.adet)}</td>
    <td class="r">${para(k.birim_fiyat)}</td><td class="r"><b>${para((Number(k.adet) || 0) * (Number(k.birim_fiyat) || 0))}</b></td></tr>`).join('');
  const tp = hesapla(t.kalemler || [], t.kdv_aktif, t.kdv_orani);
  const bilgi = (b, v) => v ? `<div class="bl"><span>${b}</span><div>${nl(v)}</div></div>` : '';
  return `
<style>
  .pdf{width:794px;min-height:1123px;display:flex;flex-direction:column;background:#fff;color:#17123a;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.45}
  .pdf *{box-sizing:border-box}
  .hd{background:#24106E;color:#fff;padding:26px 40px;display:flex;justify-content:space-between;align-items:center;border-bottom:5px solid #B8862A}
  .hd img{height:62px}
  .hd .t{text-align:right}.hd .t h1{margin:0;font-size:26px;letter-spacing:.08em}.hd .t div{opacity:.85;margin-top:4px}
  .bd{padding:28px 40px;flex:1}
  .meta{display:flex;gap:20px;margin-bottom:22px}
  .box{flex:1;border:1px solid #e4e0f3;border-radius:10px;padding:14px 16px}
  .box h4{margin:0 0 6px;font-size:11px;color:#6b6788;text-transform:uppercase;letter-spacing:.08em}
  .box b{font-size:15px}
  table{width:100%;border-collapse:collapse}
  th{background:#24106E;color:#fff;padding:10px 12px;font-size:12px;text-align:left}
  td{padding:11px 12px;border-bottom:1px solid #ece9f6;vertical-align:top}
  .c{text-align:center;width:56px}.r{text-align:right;white-space:nowrap;width:120px}
  th.c{text-align:center}th.r{text-align:right}
  .tot{margin:18px 0 0 auto;width:300px}
  .tot div{display:flex;justify-content:space-between;padding:7px 12px}
  .tot .g{background:linear-gradient(135deg,#E0B24F,#B8862A);color:#1b1040;font-size:16px;font-weight:700;border-radius:8px;margin-top:6px;padding:11px 12px}
  .info{margin-top:26px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .bl{border-left:4px solid #B8862A;background:#faf8f2;padding:10px 14px;border-radius:0 8px 8px 0}
  .bl span{display:block;font-size:11px;color:#6b6788;text-transform:uppercase;letter-spacing:.08em;margin-bottom:3px}
  .iban{margin-top:16px;border:1px dashed #B8862A;border-radius:10px;padding:12px 16px;background:#fffdf7}
  .iban b{font-size:15px;letter-spacing:.04em}
  .ft{margin-top:0;padding:16px 40px;background:#f5f3fb;color:#6b6788;font-size:11.5px;display:flex;justify-content:space-between;gap:20px}
  .note{margin-top:18px;font-size:11.5px;color:#6b6788}
</style>
<div class="pdf">
  <div class="hd">
    <img src="/assets/img/logo-white.png" alt="" crossorigin="anonymous">
    <div class="t"><h1>FİYAT TEKLİFİ</h1><div>${esc(t.teklif_no || 'Taslak')}</div><div>${f(tarih)}</div></div>
  </div>
  <div class="bd">
    <div class="meta">
      <div class="box"><h4>Sayın</h4><b>${esc(t.musteri_ad)}</b>${t.musteri_telefon ? `<div>${esc(t.musteri_telefon)}</div>` : ''}</div>
      <div class="box"><h4>Teklif geçerlilik tarihi</h4><b>${f(gecerli)}</b><div>${Number(t.gecerlilik_gun) || 7} gün geçerlidir</div></div>
    </div>
    <table>
      <thead><tr><th class="c">#</th><th>Hizmet / Ürün</th><th class="c">Adet</th><th class="r">Birim Fiyat</th><th class="r">Tutar</th></tr></thead>
      <tbody>${satirlar}</tbody>
    </table>
    <div class="tot">
      <div><span>Ara toplam</span><span>${para(tp.ara)}</span></div>
      ${t.kdv_aktif ? `<div><span>KDV (%${Number(t.kdv_orani)})</span><span>${para(tp.kdv)}</span></div>` : '<div><span>KDV</span><span>Dahil değildir</span></div>'}
      <div class="g"><span>Genel toplam</span><span>${para(tp.genel)}</span></div>
    </div>
    <div class="info">${bilgi('Teslim süresi', t.teslim_suresi)}${bilgi('Ödeme koşulları', t.odeme_kosullari)}</div>
    ${t.notlar ? `<div class="info" style="grid-template-columns:1fr">${bilgi('Notlar', t.notlar)}</div>` : ''}
    ${a?.iban ? `<div class="iban"><div style="font-size:11px;color:#6b6788;text-transform:uppercase;letter-spacing:.08em">Banka bilgileri</div><b>${esc(a.iban)}</b>${a.iban_sahibi ? `<div>${esc(a.iban_sahibi)}</div>` : ''}</div>` : ''}
    <div class="note">Fiyatlar, teklifte belirtilen işlem ve malzemeler için geçerlidir. Kumaş renkleri kartela üzerinden onaylanır.</div>
  </div>
  <div class="ft">
    <div><b>${esc(a?.firma_adi || 'Atölye Döşeme')}</b><br>${esc(a?.adres || '')}</div>
    <div style="text-align:right">${esc(a?.telefon || '')}<br>${esc(a?.web || '')}</div>
  </div>
</div>`;
}

export async function pdfUret(teklif, ayarlar) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-10000px;top:0;';
  host.innerHTML = sablon(teklif, ayarlar);
  document.body.appendChild(host);
  try {
    const el = host.querySelector('.pdf');
    await Promise.all(Array.from(host.querySelectorAll('img')).map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; }))));
    const canvas = await html2canvas(el, { scale: 2, backgroundColor: '#ffffff', useCORS: true });
    const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
    const W = 210, H = 297;
    const imgH = (canvas.height * W) / canvas.width;
    const data = canvas.toDataURL('image/jpeg', 0.92);
    let y = 0;
    pdf.addImage(data, 'JPEG', 0, y, W, imgH);
    let kalan = imgH - H;
    while (kalan > 0.5) { pdf.addPage(); y -= H; pdf.addImage(data, 'JPEG', 0, y, W, imgH); kalan -= H; }
    return pdf.output('blob');
  } finally { host.remove(); }
}
