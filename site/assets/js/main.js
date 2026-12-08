// Atölye Döşeme — site etkileşimleri
(function () {
  const WA_NUMBER = '905306426999';

  // Header: scroll'da cam efekti
  const header = document.getElementById('header');
  const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 30);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Mobil menü
  const burger = document.getElementById('burger');
  const nav = document.getElementById('nav');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.classList.toggle('is-open', open);
    burger.setAttribute('aria-expanded', String(open));
    header.classList.add('is-scrolled');
  });
  nav.querySelectorAll('a').forEach((a) =>
    a.addEventListener('click', () => {
      nav.classList.remove('is-open');
      burger.classList.remove('is-open');
      burger.setAttribute('aria-expanded', 'false');
      onScroll();
    })
  );

  // Görünürlükte beliren öğeler
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
    }),
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );
  document.querySelectorAll('.reveal').forEach((el, i) => {
    if (!el.classList.contains('reveal--delay')) el.style.transitionDelay = ((i % 4) * 0.07) + 's';
    io.observe(el);
  });

  // Önce / Sonra kaydırıcısı
  const range = document.getElementById('baRange');
  const before = document.getElementById('baBefore');
  const handle = document.getElementById('baHandle');
  if (range && before && handle) {
  const setBA = (v) => {
    before.style.clipPath = `inset(0 ${100 - v}% 0 0)`;
    handle.style.left = v + '%';
  };
  range.addEventListener('input', (e) => setBA(e.target.value));
  setBA(range.value);
  }

  // Renk önizleme: kumaş alanı maskeyle bulunur, parlaklık korunarak yeniden boyanır
  const cv = document.getElementById('baCanvas');
  const sw = document.getElementById('swatches');
  if (cv && sw) {
    const RENKLER = { // h: ton (0-360), s: doygunluk, l: ortalama parlaklık
      antrasit: { ad: 'Antrasit', h: 220, s: 0.07, l: 0.27 },
      lacivert: { ad: 'Lacivert', h: 227, s: 0.58, l: 0.20 },
      zumrut: { ad: 'Zümrüt yeşil', h: 156, s: 0.64, l: 0.21 },
      bordo: { ad: 'Bordo', h: 346, s: 0.62, l: 0.22 },
    };
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    const imgEl = document.getElementById('baAfterImg');
    let orig = null, alpha = null, meanL = 0.45, hazir = false;
    const cache = {};

    const rgb2hsl = (r, g, b) => {
      r /= 255; g /= 255; b /= 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
      let h = 0, s = 0;
      if (d) {
        s = d / (1 - Math.abs(2 * l - 1));
        h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
        h *= 60; if (h < 0) h += 360;
      }
      return [h, s, l];
    };
    const hsl2rgb = (h, s, l) => {
      const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
      const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
      return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
    };

    const yukle = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    Promise.all([yukle(imgEl.currentSrc || imgEl.src), yukle('assets/img/sonra-mask.webp')]).then(([foto, maske]) => {
      const W = cv.width, H = cv.height;
      ctx.drawImage(foto, 0, 0, W, H);
      orig = ctx.getImageData(0, 0, W, H);
      ctx.clearRect(0, 0, W, H); ctx.drawImage(maske, 0, 0, W, H);
      const m = ctx.getImageData(0, 0, W, H).data;
      alpha = new Uint8Array(W * H);
      let top = 0, n = 0;
      for (let i = 0; i < W * H; i++) {
        alpha[i] = m[i * 4];
        if (alpha[i] > 200) { top += rgb2hsl(orig.data[i * 4], orig.data[i * 4 + 1], orig.data[i * 4 + 2])[2]; n++; }
      }
      meanL = n ? top / n : 0.45;
      hazir = true; sw.hidden = false;
    }).catch(() => { /* görseller yüklenemezse seçici gizli kalır */ });

    const boya = (k) => {
      if (cache[k]) return cache[k];
      const t = RENKLER[k], W = cv.width, H = cv.height;
      const out = new ImageData(new Uint8ClampedArray(orig.data), W, H), d = out.data;
      for (let i = 0; i < W * H; i++) {
        const a = alpha[i] / 255; if (!a) continue;
        const p = i * 4, [, , l] = rgb2hsl(d[p], d[p + 1], d[p + 2]);
        const rel = l / meanL;
        const nl = Math.min(0.92, Math.max(0.02, t.l * Math.pow(rel, 1.05)));
        const ns = t.s * (rel < 1 ? 1 : Math.max(0.55, 1 - (rel - 1) * 0.6));
        const [r, g, b] = hsl2rgb(t.h, Math.min(1, ns), nl);
        d[p] = d[p] * (1 - a) + r * a; d[p + 1] = d[p + 1] * (1 - a) + g * a; d[p + 2] = d[p + 2] * (1 - a) + b * a;
      }
      return (cache[k] = out);
    };

    const cta = document.getElementById('swCta');
    sw.addEventListener('click', (e) => {
      const b = e.target.closest('.sw'); if (!b || !hazir) return;
      const k = b.dataset.renk;
      sw.querySelectorAll('.sw').forEach((x) => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-checked', on); });
      if (k === 'hardal') { cv.classList.remove('is-on'); cta.href = 'teklif-al.html'; return; }
      cv.classList.remove('is-on');
      requestAnimationFrame(() => {
        ctx.putImageData(boya(k), 0, 0);
        cv.classList.add('is-on');
      });
      cta.href = 'teklif-al.html?renk=' + encodeURIComponent(RENKLER[k].ad);
    });
  }

  // İletişim formu -> WhatsApp mesajı
  const form = document.getElementById('contactForm');
  if (form) form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = new FormData(form);
    let ok = true;
    ['ad', 'tel'].forEach((k) => {
      const input = form.elements[k];
      const bad = !String(data.get(k) || '').trim();
      input.classList.toggle('is-invalid', bad);
      if (bad) ok = false;
    });
    if (!ok) {
      document.getElementById('formNote').textContent = 'Lütfen ad soyad ve telefon alanlarını doldurun.';
      return;
    }
    const msg =
      `Merhaba, ücretsiz keşif talep ediyorum.\n` +
      `Ad Soyad: ${data.get('ad')}\n` +
      `Telefon: ${data.get('tel')}\n` +
      `Hizmet: ${data.get('hizmet')}\n` +
      (String(data.get('mesaj')).trim() ? `Not: ${data.get('mesaj')}` : '');
    window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
  });

  // Yıl
  document.getElementById('year').textContent = new Date().getFullYear();
})();
