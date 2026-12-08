-- =====================================================================
-- Atölye Döşeme — Supabase şeması
-- Supabase panelinde SQL Editor'a yapıştırıp bir kez çalıştırın.
-- Tekrar çalıştırmak güvenlidir (IF NOT EXISTS / OR REPLACE kullanıldı).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0) Yönetici kontrolü
--    Yönetim paneline tek kullanıcı girer. Supabase Auth'ta bu e-posta ile
--    oluşturulan kullanıcı "yönetici" sayılır. (Panelde kullanıcı adı:
--    atolyekayseri → arka planda bu e-postaya eşlenir.)
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') = 'atolyekayseri@atolyekayseri.com'
$$;

-- updated_at otomatik güncelleme
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 1) Müşteri talepleri
-- ---------------------------------------------------------------------
create table if not exists public.talepler (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  ad               text not null check (char_length(ad) between 2 and 120),
  telefon          text not null check (char_length(telefon) between 7 and 30),
  urun_turu        text,
  islem            text,
  olculer          text,
  model_istegi     text,
  aciklama         text,
  fotograflar      text[] not null default '{}',   -- Storage yolları
  durum            text not null default 'yeni'
                   check (durum in ('yeni', 'teklif_verildi', 'onaylandi', 'iptal')),
  ic_not           text,
  okundu           boolean not null default false,
  kvkk_onay        boolean not null default false,
  kvkk_onay_zamani timestamptz
);

create index if not exists talepler_created_idx on public.talepler (created_at desc);
create index if not exists talepler_durum_idx   on public.talepler (durum);

drop trigger if exists talepler_updated on public.talepler;
create trigger talepler_updated before update on public.talepler
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2) Teklifler
-- ---------------------------------------------------------------------
create sequence if not exists public.teklif_no_seq;

create table if not exists public.teklifler (
  id               uuid primary key default gen_random_uuid(),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  talep_id         uuid references public.talepler(id) on delete set null,
  teklif_no        text unique,
  musteri_ad       text not null,
  musteri_telefon  text,
  kalemler         jsonb not null default '[]'::jsonb,  -- [{aciklama, adet, birim_fiyat}]
  kdv_aktif        boolean not null default true,
  kdv_orani        numeric(5,2) not null default 20,
  ara_toplam       numeric(12,2) not null default 0,
  kdv_tutari       numeric(12,2) not null default 0,
  genel_toplam     numeric(12,2) not null default 0,
  gecerlilik_gun   integer not null default 7,
  teslim_suresi    text,
  odeme_kosullari  text,
  notlar           text,
  durum            text not null default 'taslak'
                   check (durum in ('taslak', 'gonderildi', 'onaylandi', 'reddedildi'))
);

create index if not exists teklifler_talep_idx   on public.teklifler (talep_id);
create index if not exists teklifler_created_idx on public.teklifler (created_at desc);

-- Teklif numarası: ATL-2026-001
create or replace function public.teklif_no_ata()
returns trigger
language plpgsql
as $$
begin
  if new.teklif_no is null or new.teklif_no = '' then
    new.teklif_no := 'ATL-' || to_char(now() at time zone 'Europe/Istanbul', 'YYYY') || '-'
                     || lpad(nextval('public.teklif_no_seq')::text, 3, '0');
  end if;
  return new;
end;
$$;

drop trigger if exists teklifler_no on public.teklifler;
create trigger teklifler_no before insert on public.teklifler
  for each row execute function public.teklif_no_ata();

drop trigger if exists teklifler_updated on public.teklifler;
create trigger teklifler_updated before update on public.teklifler
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 3) Firma ayarları (tek satır) — teklif şablonu bu bilgileri kullanır
-- ---------------------------------------------------------------------
create table if not exists public.ayarlar (
  id                          integer primary key default 1 check (id = 1),
  firma_adi                   text not null default 'Atölye Döşeme',
  telefon                     text not null default '0530 642 69 99',
  adres                       text not null default 'Osmanlı Mah. Işıldak Sk. No: 1/B, 38150 Melikgazi / Kayseri',
  web                         text not null default 'atolyekayseri.com',
  iban                        text,
  iban_sahibi                 text,
  varsayilan_kdv_aktif        boolean not null default true,
  varsayilan_kdv_orani        numeric(5,2) not null default 20,
  varsayilan_gecerlilik_gun   integer not null default 7,
  varsayilan_teslim_suresi    text,
  varsayilan_odeme_kosullari  text,
  updated_at                  timestamptz not null default now()
);

insert into public.ayarlar (id) values (1) on conflict (id) do nothing;

drop trigger if exists ayarlar_updated on public.ayarlar;
create trigger ayarlar_updated before update on public.ayarlar
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 4) Satır düzeyi güvenlik (RLS)
--    Sadece yönetici okuyup yazabilir. Anonim (herkese açık) erişim YOK.
--    Siteden gelen formu Cloudflare Worker, gizli (service) anahtarla kaydeder.
-- ---------------------------------------------------------------------
alter table public.talepler  enable row level security;
alter table public.teklifler enable row level security;
alter table public.ayarlar   enable row level security;

drop policy if exists talepler_admin  on public.talepler;
drop policy if exists teklifler_admin on public.teklifler;
drop policy if exists ayarlar_admin   on public.ayarlar;

create policy talepler_admin  on public.talepler  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy teklifler_admin on public.teklifler for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy ayarlar_admin   on public.ayarlar   for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Anonim role hiçbir yetki almasın
revoke all on public.talepler  from anon;
revoke all on public.teklifler from anon;
revoke all on public.ayarlar   from anon;

-- ---------------------------------------------------------------------
-- 5) Özel fotoğraf klasörü (Storage)
--    Herkese kapalı. Yükleme Worker'dan, görüntüleme yöneticiden.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('talep-fotograflari', 'talep-fotograflari', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists talep_foto_okuma on storage.objects;
drop policy if exists talep_foto_silme on storage.objects;

create policy talep_foto_okuma on storage.objects for select to authenticated
  using (bucket_id = 'talep-fotograflari' and public.is_admin());
create policy talep_foto_silme on storage.objects for delete to authenticated
  using (bucket_id = 'talep-fotograflari' and public.is_admin());

-- ---------------------------------------------------------------------
-- 6) Panelde canlı bildirim (yeni talep gelince rozet anında güncellensin)
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'talepler'
  ) then
    alter publication supabase_realtime add table public.talepler;
  end if;
end $$;

-- 6) Tablo izinleri (yeni Supabase projelerinde otomatik verilmez)
grant usage on schema public to service_role, authenticated;
grant all on public.talepler, public.teklifler, public.ayarlar to service_role;
grant select, insert, update, delete on public.talepler, public.teklifler, public.ayarlar to authenticated;
grant usage, select on all sequences in schema public to service_role, authenticated;
