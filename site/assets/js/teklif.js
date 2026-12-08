(() => {
  const form = document.getElementById('teklifForm');
  if (!form) return;
  const MAX = 5, MAX_DIM = 1600, QUALITY = 0.82;
  const input = document.getElementById('fotoInput');
  const list = document.getElementById('fotoList');
  const note = document.getElementById('teklifNote');
  const btn = document.getElementById('teklifBtn');
  let files = []; // {blob, url, name}

  // Turnstile (anahtar tanımlıysa)
  const siteKey = document.querySelector('meta[name="turnstile-sitekey"]')?.content || '';
  if (siteKey) {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js'; s.async = true; s.defer = true;
    document.head.appendChild(s);
    const box = document.getElementById('turnstileBox');
    box.className = 'cf-turnstile turnstile';
    box.dataset.sitekey = siteKey; box.dataset.language = 'tr';
  }

  // Renk önizlemeden gelindiyse model alanını doldur
  const renk = new URLSearchParams(location.search).get('renk');
  if (renk && form.elements.model_istegi) form.elements.model_istegi.value = 'Seçilen renk: ' + renk.slice(0, 40);

  const say = (t, bad) => { note.textContent = t; note.classList.toggle('is-error', !!bad); };

  function compress(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const u = URL.createObjectURL(file);
      img.onload = () => {
        let { width: w, height: h } = img;
        const k = Math.min(1, MAX_DIM / Math.max(w, h));
        w = Math.round(w * k); h = Math.round(h * k);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(u);
        c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', QUALITY);
      };
      img.onerror = () => { URL.revokeObjectURL(u); reject(new Error('img')); };
      img.src = u;
    });
  }

  function render() {
    list.innerHTML = '';
    files.forEach((f, i) => {
      const d = document.createElement('div'); d.className = 'upload__item';
      const im = document.createElement('img'); im.src = f.url; im.alt = 'Seçilen fotoğraf ' + (i + 1);
      const x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Fotoğrafı kaldır'); x.textContent = '×';
      x.onclick = () => { URL.revokeObjectURL(f.url); files.splice(i, 1); render(); };
      d.append(im, x); list.appendChild(d);
    });
  }

  input.addEventListener('change', async () => {
    const chosen = Array.from(input.files || []);
    input.value = '';
    if (!chosen.length) return;
    if (files.length + chosen.length > MAX) say(`En fazla ${MAX} fotoğraf ekleyebilirsiniz.`, true);
    say('Fotoğraflar hazırlanıyor…');
    for (const f of chosen.slice(0, MAX - files.length)) {
      try {
        const blob = await compress(f);
        files.push({ blob, url: URL.createObjectURL(blob), name: 'foto.jpg' });
      } catch { say('Bir fotoğraf okunamadı (HEIC olabilir). JPG/PNG deneyin.', true); }
    }
    render();
    if (note.textContent === 'Fotoğraflar hazırlanıyor…') say('');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ad = form.elements.ad, tel = form.elements.telefon, kv = form.elements.kvkk;
    const badAd = ad.value.trim().length < 2;
    const badTel = tel.value.replace(/\D/g, '').length < 10;
    ad.classList.toggle('is-invalid', badAd); tel.classList.toggle('is-invalid', badTel);
    if (badAd || badTel) return say('Lütfen ad soyad ve geçerli bir telefon numarası girin.', true);
    if (!kv.checked) return say('Devam etmek için KVKK onayını işaretleyin.', true);

    const fd = new FormData();
    ['ad', 'telefon', 'urun_turu', 'olculer', 'model_istegi', 'aciklama', 'web'].forEach((k) => fd.append(k, form.elements[k].value));
    fd.append('islem', Array.from(form.querySelectorAll('input[name="islem"]:checked')).map((c) => c.value).join(', '));
    fd.append('kvkk', '1');
    const tk = form.querySelector('[name="cf-turnstile-response"]'); if (tk) fd.append('cf-turnstile-response', tk.value);
    files.forEach((f, i) => fd.append('foto', f.blob, `foto-${i + 1}.jpg`));

    btn.disabled = true; btn.textContent = 'Gönderiliyor…'; say('');
    try {
      const r = await fetch('/api/talep', { method: 'POST', body: fd });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) throw new Error((d.hata || 'Gönderilemedi.'));
      form.hidden = true; document.getElementById('teklifOk').hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      say(err.message || 'Gönderilemedi.', true);
      btn.disabled = false; btn.textContent = 'Teklif İste';
      if (window.turnstile) try { window.turnstile.reset(); } catch {}
    }
  });
})();
