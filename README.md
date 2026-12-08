# Atölye Döşeme web sitesi

- `site/`        Tanıtım sitesi (statik). Ortak header/footer ve hizmet sayfaları `site/_kaynak/build.py` ile üretilir.
- `scripts/`     Yayın öncesi derleme betikleri.
- `supabase/`    Veritabanı şeması ve güvenlik kuralları.

Yayın: GitHub'a push → Cloudflare otomatik derler ve yayınlar.
Derleme komutu: `npm run build` · Dağıtım komutu: `npx wrangler deploy`
