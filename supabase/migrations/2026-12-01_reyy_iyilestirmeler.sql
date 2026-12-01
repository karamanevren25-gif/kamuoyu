-- Reyy — veritabanı iyileştirmeleri (2026-12-01)
-- Supabase panelinde: SQL Editor → bu dosyanın içeriğini yapıştır → Run.
-- Her adım tekrar çalıştırılabilir (idempotent). Uygulama bu adımlar olmadan da çalışır;
-- adımlar uygulandıkça yeni özellikler devreye girer.

------------------------------------------------------------------------
-- 1) Gerçek yayıncı adı (Google News linkleri news.google.com yönlendirmesi olduğu için)
--    /api/ingest bu sütunu doldurur; uygulama kartta "Kaynak: Hürriyet" gibi gösterir.
------------------------------------------------------------------------
alter table public.topics add column if not exists source_name text;


------------------------------------------------------------------------
-- 2) Oy hız sınırı (bot / betikle toplu sahte oy basmaya karşı ilk savunma)
--    Aynı IP adresinden 10 dakikada en fazla 300 oy. Türkiye'de mobil operatörler
--    çok sayıda kullanıcıyı aynı IP'nin arkasında topladığı (CGNAT) için sınır bilerek cömert.
--    Kalıcı çözüm: Supabase anonim giriş (anonymous sign-in) + Cloudflare Turnstile.
------------------------------------------------------------------------
create table if not exists public.vote_rate_log (
  id         bigserial primary key,
  ip         text        not null,
  created_at timestamptz not null default now()
);
create index if not exists vote_rate_log_ip_time on public.vote_rate_log (ip, created_at);
create index if not exists vote_rate_log_time on public.vote_rate_log (created_at);
alter table public.vote_rate_log enable row level security; -- politika yok → dışarıdan okunamaz/yazılamaz

create or replace function public.reyy_vote_rate_guard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  hdr  json;
  v_ip text;
  hits int;
begin
  hdr := nullif(current_setting('request.headers', true), '')::json;
  v_ip := coalesce(hdr->>'cf-connecting-ip', split_part(coalesce(hdr->>'x-forwarded-for', ''), ',', 1));
  v_ip := nullif(trim(v_ip), '');
  if v_ip is null then
    return new; -- doğrudan veritabanı/servis bağlantısı: sınırlama yok
  end if;

  select count(*) into hits
  from public.vote_rate_log
  where vote_rate_log.ip = v_ip
    and created_at > now() - interval '10 minutes';

  if hits >= 300 then
    raise exception 'rate_limited' using errcode = 'P0001',
      hint = 'Çok kısa sürede çok fazla oy gönderildi';
  end if;

  insert into public.vote_rate_log (ip) values (v_ip);

  -- 1 günden eski kayıtları sil (gizlilik politikasında belirtildiği gibi)
  delete from public.vote_rate_log where created_at < now() - interval '1 day';

  return new;
end;
$$;

-- ⚠️ Aşağıdaki satırdaki tablo adını kendi oy tablonuzla değiştirin.
--    Emin değilseniz önce şunu çalıştırıp cast_vote'un hangi tabloya yazdığına bakın:
--      select pg_get_functiondef('public.cast_vote'::regproc);
drop trigger if exists reyy_vote_rate_guard on public.votes;
create trigger reyy_vote_rate_guard
  before insert on public.votes
  for each row execute function public.reyy_vote_rate_guard();


------------------------------------------------------------------------
-- 3) Kontrol: yayında olmayan konular herkese açık mı?
--    Uygulama artık genel ziyaretçi için yalnızca status=live ister, ama asıl koruma RLS'tir.
--    Aşağıdaki sorgu topics tablosundaki politikaları listeler; anon rolü için
--    "status = 'live'" koşulu olmayan bir SELECT politikası varsa bekleyen/reddedilen
--    konular da dışarıdan okunabilir demektir.
------------------------------------------------------------------------
select policyname, roles, cmd, qual
from pg_policies
where schemaname = 'public' and tablename = 'topics';
