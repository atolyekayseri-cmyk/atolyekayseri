// Atölye Döşeme — talep uç noktası (Cloudflare Worker)
// POST /api/talep  (multipart/form-data)  → Supabase'e kayıt + fotoğraf yükleme + e-posta bildirimi
// Gizli değerler (Cloudflare "Secrets"): SUPABASE_SERVICE_KEY, RESEND_API_KEY, TURNSTILE_SECRET
// Düz değerler (wrangler.jsonc "vars"): SUPABASE_URL, NOTIFY_EMAIL, MAIL_FROM

const MAX_FILES = 5;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const BUCKET = 'talep-fotograflari';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);
const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET) return true; // henüz tanımlanmadıysa atla
  if (!token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const d = await r.json().catch(() => ({}));
  return !!d.success;
}

// Yeni tip anahtarlar (sb_secret_...) JWT değildir: yalnızca apikey başlığı gönderilir.
// Eski tip (eyJ... service_role JWT) anahtarlar için Authorization da eklenir.
const sbHeaders = (env, extra = {}) => {
  const key = String(env.SUPABASE_SERVICE_KEY || '').trim();
  const h = { apikey: key, ...extra };
  if (!key.startsWith('sb_')) h.authorization = `Bearer ${key}`;
  return h;
};

async function handleTalep(request, env, ctx) {
  const ct = request.headers.get('content-type') || '';
  if (!ct.includes('multipart/form-data')) return json({ ok: false, hata: 'Geçersiz istek.' }, 400);

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, hata: 'Form okunamadı.' }, 400); }

  // Bot tuzağı: görünmez alan doluysa sessizce başarılı say
  if (clean(form.get('web'), 50)) return json({ ok: true });

  if (!env.SUPABASE_SERVICE_KEY || !env.SUPABASE_URL) {
    return json({ ok: false, hata: 'Sunucu ayarı eksik (kod anahtar-yok). Lütfen bizi arayın veya WhatsApp’tan yazın.' }, 500);
  }
  const ip = request.headers.get('cf-connecting-ip') || '';
  if (!(await verifyTurnstile(env, form.get('cf-turnstile-response'), ip))) {
    return json({ ok: false, hata: 'Güvenlik doğrulaması başarısız. Sayfayı yenileyip tekrar deneyin.' }, 400);
  }

  const ad = clean(form.get('ad'), 120);
  const telefon = clean(form.get('telefon'), 30);
  const digits = telefon.replace(/\D/g, '');
  if (ad.length < 2) return json({ ok: false, hata: 'Lütfen ad soyad girin.' }, 400);
  if (digits.length < 10 || digits.length > 13) return json({ ok: false, hata: 'Lütfen geçerli bir telefon numarası girin.' }, 400);
  if (form.get('kvkk') !== '1') return json({ ok: false, hata: 'Devam etmek için KVKK aydınlatma metnini onaylamalısınız.' }, 400);

  const files = form.getAll('foto').filter((f) => typeof f === 'object' && f && f.size > 0);
  if (files.length > MAX_FILES) return json({ ok: false, hata: `En fazla ${MAX_FILES} fotoğraf yükleyebilirsiniz.` }, 400);
  for (const f of files) {
    if (!ALLOWED[f.type]) return json({ ok: false, hata: 'Yalnızca JPG, PNG veya WebP fotoğraf yüklenebilir.' }, 400);
    if (f.size > MAX_FILE_BYTES) return json({ ok: false, hata: 'Fotoğraf boyutu 5 MB’ı geçemez.' }, 400);
  }

  const kayit = {
    ad, telefon,
    urun_turu: clean(form.get('urun_turu'), 120) || null,
    islem: clean(form.get('islem'), 300) || null,
    olculer: clean(form.get('olculer'), 500) || null,
    model_istegi: clean(form.get('model_istegi'), 500) || null,
    aciklama: clean(form.get('aciklama'), 2000) || null,
    kvkk_onay: true,
    kvkk_onay_zamani: new Date().toISOString(),
  };

  // 1) Kaydı oluştur
  const ins = await fetch(`${env.SUPABASE_URL}/rest/v1/talepler`, {
    method: 'POST',
    headers: sbHeaders(env, { 'content-type': 'application/json', prefer: 'return=representation' }),
    body: JSON.stringify(kayit),
  });
  if (!ins.ok) {
    const detay = await ins.text();
    console.error('insert', ins.status, detay);
    return json({ ok: false, hata: `Talebiniz kaydedilemedi (kod ${ins.status}). Lütfen bizi arayın veya WhatsApp’tan yazın.`, kod: ins.status, detay: detay.slice(0, 200) }, 502);
  }
  const [row] = await ins.json();

  // 2) Fotoğrafları özel klasöre yükle
  const yollar = [];
  let i = 0;
  for (const f of files) {
    i++;
    const path = `${row.id}/${i}.${ALLOWED[f.type]}`;
    const up = await fetch(`${env.SUPABASE_URL}/storage/v1/object/${BUCKET}/${path}`, {
      method: 'POST',
      headers: sbHeaders(env, { 'content-type': f.type, 'x-upsert': 'true' }),
      body: await f.arrayBuffer(),
    });
    if (up.ok) yollar.push(path); else console.error('upload', up.status, await up.text());
  }
  if (yollar.length) {
    await fetch(`${env.SUPABASE_URL}/rest/v1/talepler?id=eq.${row.id}`, {
      method: 'PATCH',
      headers: sbHeaders(env, { 'content-type': 'application/json' }),
      body: JSON.stringify({ fotograflar: yollar }),
    });
  }

  // 3) E-posta bildirimi (yanıtı geciktirmesin)
  ctx.waitUntil(sendMail(env, { ...kayit, fotoSayisi: yollar.length, id: row.id }));

  return json({ ok: true });
}

async function sendMail(env, t) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return;
  const satir = (k, v) => v ? `<tr><td style="padding:6px 12px;color:#666;vertical-align:top">${k}</td><td style="padding:6px 12px"><b>${escHtml(v)}</b></td></tr>` : '';
  const waLink = 'https://wa.me/90' + t.telefon.replace(/\D/g, '').replace(/^(90|0)/, '');
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;border:1px solid #e5e2f0;border-radius:12px;overflow:hidden">
    <div style="background:#24106E;color:#fff;padding:16px 20px"><b style="font-size:18px">Yeni teklif talebi</b></div>
    <table style="width:100%;border-collapse:collapse;font-size:14px">
      ${satir('Ad Soyad', t.ad)}${satir('Telefon', t.telefon)}${satir('Ürün', t.urun_turu)}${satir('İşlem', t.islem)}
      ${satir('Ölçüler', t.olculer)}${satir('Model / kumaş', t.model_istegi)}${satir('Açıklama', t.aciklama)}
      ${satir('Fotoğraf', t.fotoSayisi ? t.fotoSayisi + ' adet (panelden görüntüleyin)' : 'Yok')}
    </table>
    <div style="padding:16px 20px"><a href="${waLink}" style="background:#B8862A;color:#1b1040;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:bold;margin-right:8px">WhatsApp’tan yaz</a>
    <a href="https://atolyekayseri.com/yonetim" style="background:#24106E;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:bold">Panele git</a></div></div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Atölye Kayseri <onboarding@resend.dev>',
      to: [env.NOTIFY_EMAIL],
      subject: `Yeni talep: ${t.ad} — ${t.urun_turu || 'mobilya'}`,
      html,
    }),
  });
  if (!r.ok) console.error('mail', r.status, await r.text());
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/talep') {
      if (request.method !== 'POST') return json({ ok: false, hata: 'Yöntem desteklenmiyor.' }, 405);
      try { return await handleTalep(request, env, ctx); }
      catch (e) { console.error(e); return json({ ok: false, hata: 'Beklenmeyen bir hata oluştu.' }, 500); }
    }
    return env.ASSETS.fetch(request);
  },

  // Supabase ücretsiz planda duraklamasın diye haftada birkaç kez hafif sorgu
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(fetch(`${env.SUPABASE_URL}/rest/v1/ayarlar?select=id&limit=1`, { headers: sbHeaders(env) }));
  },
};
