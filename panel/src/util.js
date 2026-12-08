export const DURUMLAR = {
  yeni: { ad: 'Yeni', renk: 'gold' },
  teklif_verildi: { ad: 'Teklif verildi', renk: 'blue' },
  onaylandi: { ad: 'Onaylandı', renk: 'green' },
  iptal: { ad: 'İptal', renk: 'gray' },
};

export function waNumber(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('90') && d.length >= 12) return d;
  if (d.startsWith('0')) return '90' + d.slice(1);
  if (d.length === 10) return '90' + d;
  return d;
}

export function zaman(iso) {
  const t = new Date(iso);
  const sn = (Date.now() - t.getTime()) / 1000;
  if (sn < 60) return 'şimdi';
  if (sn < 3600) return Math.floor(sn / 60) + ' dk önce';
  if (sn < 86400) return Math.floor(sn / 3600) + ' sa önce';
  if (sn < 86400 * 7) return Math.floor(sn / 86400) + ' gün önce';
  return t.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export const tamTarih = (iso) =>
  new Date(iso).toLocaleString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function bip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = 880; g.gain.value = 0.08;
    o.connect(g); g.connect(ctx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    o.stop(ctx.currentTime + 0.5);
  } catch { /* ses çalınamadı */ }
}
