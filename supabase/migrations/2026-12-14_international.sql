-- Reyy — uluslararası sürüm (2026-12-14)
-- ABD, Kanada, Birleşik Krallık ve AB için bölge + çok dilli içerik.
-- Supabase → SQL Editor → bu dosyanın tamamını yapıştır → Run.
-- ⚠️ Yeni sürümü Vercel'e yayınlamadan ÖNCE çalıştır: uygulama artık "region" sütununa göre konu çekiyor.
-- Tekrar çalıştırılabilir (idempotent). Hiçbir konu veya oy silinmez.

------------------------------------------------------------------------
-- 1) Bölge sütunu. Mevcut (Türkçe) konular 'tr' olarak işaretlenir;
--    uygulama 'tr' bölgesini sunmadığı için artık görünmezler ama silinmezler.
------------------------------------------------------------------------
alter table public.topics add column if not exists region text;
update public.topics set region = 'tr' where region is null;
alter table public.topics alter column region set not null;

------------------------------------------------------------------------
-- 2) Çok dilli içerik: { "en": {title, summary, forArgument, againstArgument, expertRole, expertOpinion}, "fr": {...}, ... }
--    Eski tek dilli sütunlar (title, summary...) İngilizce metinle doldurulmaya devam eder.
------------------------------------------------------------------------
alter table public.topics add column if not exists i18n jsonb;

-- Önceki adımda eklenmediyse yayıncı adı sütunu
alter table public.topics add column if not exists source_name text;

------------------------------------------------------------------------
-- 3) Ziyaretçi sorgusu (status=live, region=?, en yeniler) için indeks
------------------------------------------------------------------------
create index if not exists topics_status_region_created
  on public.topics (status, region, created_at desc);

------------------------------------------------------------------------
-- 4) Kontrol: bölgelere göre konu sayıları
------------------------------------------------------------------------
select region, status, count(*) from public.topics group by region, status order by region, status;
