-- =====================================================================
-- لوحة التحكم + الجدولة التلقائية (بدون أي خطوة يدوية)
-- =====================================================================

-- أسرار التطبيق: مفاتيح الخدمات (تقدر تحطها من لوحة التحكم) + كلمة سر الجدولة
-- مقفلة تماماً: ما يقراها إلا الخادم (service_role)
create table if not exists public.app_secrets (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_secrets enable row level security;

-- كلمة سر الجدولة تتولد تلقائياً مرة وحدة
insert into public.app_secrets(key, value)
values ('cron_secret', md5(random()::text || clock_timestamp()::text) || md5(random()::text || pg_backend_pid()::text))
on conflict (key) do nothing;

-- محاولات الدخول للوحة التحكم (حماية من التخمين)
create table if not exists public.admin_attempts (
  ip_hash      text primary key,
  fails        int not null default 0,
  window_start timestamptz not null default now()
);
alter table public.admin_attempts enable row level security;

insert into public.settings(key, value) values
  ('schedule',              '"daily"'),  -- daily | weekly
  ('schedule_day',          '5'),        -- يوم الجلب الأسبوعي (0=الأحد … 5=الجمعة) بتوقيت الرياض
  ('mr_boost',              '0'),        -- أسئلة إضافية مطلوبة الحين من لوحة التحكم
  ('clip_boost',            '0'),
  ('mr_require_approval',   'false'),    -- true = الأسئلة الجديدة تنتظر موافقتك
  ('clip_require_approval', 'false'),
  ('auto_approve_high',     'true')      -- حتى مع المراجعة: الأسئلة عالية الجودة تنعتمد تلقائياً
on conflict (key) do nothing;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on public.app_secrets, public.admin_attempts from anon, authenticated;
  end if;
end $$;

-- ---------- الجدولة ----------
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.invoke_edge(fn text)
returns bigint language plpgsql security definer set search_path = public, extensions as $$
declare u text; s text; rid bigint;
begin
  select value into u from app_secrets where key = 'project_url';
  select value into s from app_secrets where key = 'cron_secret';
  if u is null or s is null then return null; end if;  -- يتعبّى أول ما تشتغل الدوال
  select net.http_post(
    url := rtrim(u, '/') || '/functions/v1/' || fn,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', s),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000) into rid;
  return rid;
end $$;
revoke execute on function public.invoke_edge(text) from public;
do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function public.invoke_edge(text) from anon, authenticated;
  end if;
end $$;

do $$
declare j record;
begin
  for j in select jobname from cron.job where jobname like 'tfh-%' loop
    perform cron.unschedule(j.jobname);
  end loop;
end $$;
select cron.schedule('tfh-harvest-games', '*/15 * * * *',    $$select public.invoke_edge('harvest-games')$$);
select cron.schedule('tfh-harvest-clips', '5,25,45 * * * *', $$select public.invoke_edge('harvest-clips')$$);
select cron.schedule('tfh-check-links',   '40 */6 * * *',    $$select public.invoke_edge('check-links')$$);
select cron.schedule('tfh-prune',         '0 4 * * *',
  $$delete from public.job_log where at < now() - interval '30 days';
    delete from public.api_usage where day < current_date - 90;
    delete from public.admin_attempts where window_start < now() - interval '1 day';
    delete from net._http_response where created < now() - interval '2 days'$$);
