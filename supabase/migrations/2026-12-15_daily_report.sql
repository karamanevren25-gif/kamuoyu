-- Reyy — günlük rapor (2026-12-15)
-- Supabase → SQL Editor → bu dosyanın tamamını yapıştır → Run.
-- Tekrar çalıştırılabilir. Hiçbir veri silinmez.

------------------------------------------------------------------------
-- 1) Oy zamanı: "son 24 saatte kaç oy" sayabilmek için.
--    Sütun zaten varsa dokunulmaz. Yoksa eklenir; eski oylar eklenme anının saatini alır.
------------------------------------------------------------------------
alter table public.votes add column if not exists created_at timestamptz not null default now();
create index if not exists votes_created_at on public.votes (created_at);
create index if not exists votes_topic_id on public.votes (topic_id);

------------------------------------------------------------------------
-- 2) Bölge özeti: yayındaki/bekleyen konu, dönemde eklenen konu, dönemdeki ve toplam oy
------------------------------------------------------------------------
create or replace function public.reyy_report_regions(p_since timestamptz)
returns table (region text, live bigint, pending bigint, new_topics bigint, votes_period bigint, votes_total bigint)
language sql stable security definer set search_path = public
as $$
  select t.region,
         count(*) filter (where t.status = 'live'),
         count(*) filter (where t.status = 'pending'),
         count(*) filter (where t.created_at >= p_since),
         coalesce(sum(v.n_period), 0)::bigint,
         coalesce(sum(v.n_total), 0)::bigint
  from public.topics t
  left join (
    select topic_id, count(*) as n_total, count(*) filter (where created_at >= p_since) as n_period
    from public.votes group by topic_id
  ) v on v.topic_id = t.id
  where t.region is not null and t.region <> 'tr'
  group by t.region;
$$;

------------------------------------------------------------------------
-- 3) Dönemin en çok oylanan konuları (bölge başına)
------------------------------------------------------------------------
create or replace function public.reyy_report_top(p_since timestamptz, p_per_region int default 3)
returns table (region text, id bigint, title text, votes bigint)
language sql stable security definer set search_path = public
as $$
  select region, id, title, votes from (
    select t.region, t.id::bigint, t.title, count(*) as votes,
           row_number() over (partition by t.region order by count(*) desc, t.id desc) as rn
    from public.topics t
    join public.votes v on v.topic_id = t.id and v.created_at >= p_since
    where t.region is not null and t.region <> 'tr'
    group by t.region, t.id, t.title
  ) s
  where rn <= p_per_region
  order by region, votes desc;
$$;

-- Sadece sunucu (service key) çağırabilir; ziyaretçiler ve giriş yapmış kullanıcılar çağıramaz.
revoke all on function public.reyy_report_regions(timestamptz) from public, anon, authenticated;
revoke all on function public.reyy_report_top(timestamptz, int) from public, anon, authenticated;
grant execute on function public.reyy_report_regions(timestamptz) to service_role;
grant execute on function public.reyy_report_top(timestamptz, int) to service_role;

-- Kontrol: son 24 saatin özeti
select * from public.reyy_report_regions(now() - interval '1 day');
