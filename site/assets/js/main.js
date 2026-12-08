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
