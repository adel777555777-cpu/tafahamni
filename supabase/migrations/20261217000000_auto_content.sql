-- =====================================================================
-- تفهمني: المحتوى التلقائي لفقرتي «خمّن لعبة البلايستيشن» و«توقع النهاية»
-- كل الجداول مقفلة على الزوار (RLS بدون سياسات). الموقع يقرأ فقط عبر
-- دوال RPC محددة، والخادم (Edge Functions) يكتب بمفتاح service_role.
-- =====================================================================

-- ---------- إعدادات وحدود الاستهلاك ----------
create table if not exists public.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

insert into public.settings(key, value) values
  ('auto_enabled',            'true'),   -- مفتاح إيقاف عام للجلب التلقائي
  ('region',                  '"SA"'),   -- الدولة اللي لازم الفيديو يشتغل فيها
  ('yt_units_daily',          '8000'),   -- من أصل 10,000 وحدة مجانية يومياً في YouTube
  ('yt_units_games_max',      '4500'),   -- أقصى نصيب لفقرة خمن اللعبة من الوحدات
  ('gemini_calls_daily',      '60'),     -- أقصى عدد طلبات Gemini في اليوم
  ('gemini_video_sec_daily',  '21600'),  -- 6 ساعات (الحد المجاني لروابط يوتيوب 8 ساعات يومياً)
  ('mr_target_per_platform',  '500'),
  ('clip_target',             '1000'),
  ('report_threshold',        '3'),      -- عدد البلاغات المختلفة اللي توقف السؤال
  ('clip_min',                '{"funny":7,"surprise":7,"confidence":0.9}'),
  ('mr_offsets',              '{"PS1":0,"PS2":0,"PS3":0,"PS4":0}'),
  ('clip_query_idx',          '0')
on conflict (key) do nothing;

-- عدّاد الاستهلاك اليومي لكل خدمة (بتوقيت UTC، نفس توقيت تصفير حصة يوتيوب تقريباً)
create table if not exists public.api_usage (
  day     date    not null default (now() at time zone 'utc')::date,
  service text    not null,
  units   numeric not null default 0,
  calls   int     not null default 0,
  primary key (day, service)
);

-- يحجز وحدات بشكل ذرّي: يرجّع false إذا الحجز يتجاوز الحد
create or replace function public.use_quota(p_service text, p_units numeric, p_limit numeric)
returns boolean language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'utc')::date; ok boolean;
begin
  insert into api_usage(day, service) values (d, p_service) on conflict do nothing;
  update api_usage set units = units + p_units, calls = calls + 1
   where day = d and service = p_service and units + p_units <= p_limit
  returning true into ok;
  return coalesce(ok, false);
end $$;

create table if not exists public.job_log (
  id    bigserial primary key,
  at    timestamptz not null default now(),
  job   text not null,
  level text not null default 'info' check (level in ('info','warn','error')),
  msg   text not null,
  data  jsonb
);
create index if not exists job_log_at on public.job_log(at desc);

-- توحيد الأسماء لمنع التكرار ("Silent Hill 3" = "silenthill3")
create or replace function public.norm_title(t text) returns text
language sql immutable as $$ select regexp_replace(lower(coalesce(t,'')), '[^a-z0-9]+', '', 'g') $$;

-- ألعاب الفقرة الأصلية اللي رفعتها بنفسك: ما نكررها في المحتوى التلقائي
create table if not exists public.builtin_titles (name_norm text primary key, name text not null);
insert into public.builtin_titles(name_norm, name)
select public.norm_title(n), n from unnest(array[
  'GUN','Mortal Kombat: Deception','Sniper Elite III','Army of Two: The Devil''s Cartel',
  'Call of Duty: Modern Warfare 3','Dark Souls II','Resident Evil: Revelations 2','Demon''s Souls',
  'Battlefield 3','Black','Need for Speed: Underground 2','Rygar: The Legendary Adventure','Dead Space',
  'Dino Crisis','Genji: Dawn of the Samurai','Silent Hill 3','Far Cry 4','Sekiro: Shadows Die Twice',
  'Final Fight: Streetwise','Prototype','Steelrising']) as n
on conflict do nothing;

-- ---------- فقرة خمّن اللعبة ----------
create table if not exists public.mr_games (
  id          bigserial primary key,
  igdb_id     int  not null,
  platform    text not null check (platform in ('PS1','PS2','PS3','PS4')),
  name        text not null,
  name_norm   text not null,
  year        int,
  genres      int[] not null default '{}',
  themes      int[] not null default '{}',
  franchises  int[] not null default '{}',
  collections int[] not null default '{}',
  similar_ids int[] not null default '{}',
  popularity  numeric not null default 0,
  cover_url   text,
  cover_src   text not null default 'igdb',
  state       text not null default 'new' check (state in ('new','done','no_video','failed','skip')),
  attempts    int  not null default 0,
  last_error  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (igdb_id, platform)
);
create index if not exists mr_games_queue on public.mr_games(platform, state, popularity desc);

create table if not exists public.mr_questions (
  id              bigserial primary key,
  game_id         bigint not null references public.mr_games(id) on delete cascade,
  platform        text not null,
  difficulty      text not null check (difficulty in ('easy','medium','hard')),
  video_id        text not null check (video_id ~ '^[A-Za-z0-9_-]{6,20}$'),
  start_s         numeric(8,2) not null check (start_s >= 0),
  end_s           numeric(8,2) not null,
  -- [{t: الاسم, img: رابط الغلاف, igdb: رقم اللعبة}] — الإجابة الصحيحة دايماً أول عنصر، والموقع يخلطها
  options         jsonb not null check (jsonb_array_length(options) = 3),
  ai_checked      boolean not null default false,
  ai              jsonb,
  status          text not null default 'active' check (status in ('active','pending','disabled')),
  disabled_reason text,
  reports         int not null default 0,
  created_at      timestamptz not null default now(),
  last_checked_at timestamptz default now(),
  check (end_s - start_s between 8 and 15),
  unique (game_id, difficulty)
);
create index if not exists mr_q_pick on public.mr_questions(status, platform, difficulty);
create index if not exists mr_q_check on public.mr_questions(last_checked_at nulls first) where status <> 'disabled';

-- ---------- فقرة توقع النهاية ----------
create table if not exists public.clip_videos (
  video_id    text primary key check (video_id ~ '^[A-Za-z0-9_-]{6,20}$'),
  query       text,
  title       text,          -- يُمسح بعد التحليل (شروط يوتيوب: لا نخزن بياناتهم أكثر من اللازم)
  duration_s  int,
  orientation text check (orientation in ('landscape','portrait')),
  state       text not null default 'new' check (state in ('new','verifying','analyzed','rejected','failed')),
  reason      text,
  attempts    int not null default 0,
  ai          jsonb,
  created_at  timestamptz not null default now(),
  analyzed_at timestamptz
);
create index if not exists clip_videos_queue on public.clip_videos(state, created_at);

create table if not exists public.clip_questions (
  id              bigserial primary key,
  video_id        text not null references public.clip_videos(video_id) on delete cascade,
  start_s         numeric(8,2) not null check (start_s >= 0),
  pause_s         numeric(8,2) not null,
  end_s           numeric(8,2) not null,
  title_ar        text not null,
  correct         text not null,
  wrong           text[] not null check (array_length(wrong, 1) = 2),
  funny           int not null check (funny between 0 and 10),
  surprise        int not null check (surprise between 0 and 10),
  confidence      numeric not null check (confidence between 0 and 1),
  family          boolean not null,
  orientation     text not null default 'landscape',
  verified        boolean not null default false,
  ai              jsonb,
  status          text not null default 'active' check (status in ('active','pending','disabled')),
  disabled_reason text,
  reports         int not null default 0,
  created_at      timestamptz not null default now(),
  last_checked_at timestamptz default now(),
  check (pause_s - start_s between 5 and 15),
  check (end_s > pause_s and end_s - pause_s <= 20),
  unique (video_id, start_s)
);
create index if not exists clip_q_pick on public.clip_questions(status);
create index if not exists clip_q_check on public.clip_questions(last_checked_at nulls first) where status <> 'disabled';

-- ---------- البلاغات ----------
create table if not exists public.reports (
  id          bigserial primary key,
  kind        text not null check (kind in ('mr','clip')),
  question_id bigint not null,
  reason      text not null check (reason in ('inappropriate','wrong','broken','other')),
  reporter    text not null check (length(reporter) between 8 and 64),
  created_at  timestamptz not null default now(),
  unique (kind, question_id, reporter, reason)
);
create index if not exists reports_q on public.reports(kind, question_id);

-- ---------- القفل: الزوار ما يلمسون الجداول مباشرة ----------
alter table public.settings       enable row level security;
alter table public.api_usage      enable row level security;
alter table public.job_log        enable row level security;
alter table public.builtin_titles enable row level security;
alter table public.mr_games       enable row level security;
alter table public.mr_questions   enable row level security;
alter table public.clip_videos    enable row level security;
alter table public.clip_questions enable row level security;
alter table public.reports        enable row level security;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on all tables in schema public from anon, authenticated;
    revoke execute on function public.use_quota(text, numeric, numeric) from public, anon, authenticated;
  end if;
end $$;

-- ---------- دوال القراءة العامة (اللي يستخدمها الموقع) ----------
-- سؤال واحد لكل لعبة، عشوائي، مع استبعاد اللي انلعبت في الجلسة
create or replace function public.mr_sample(
  p_platforms  text[]   default null,
  p_difficulty text     default null,
  p_exclude    bigint[] default '{}',
  p_limit      int      default 40)
returns table (id bigint, igdb_id int, platform text, difficulty text,
               video_id text, start_s numeric, end_s numeric, options jsonb)
language sql stable security definer set search_path = public as $$
  select x.id, x.igdb_id, x.platform, x.difficulty, x.video_id, x.start_s, x.end_s, x.options
  from (
    select distinct on (q.game_id) q.id, g.igdb_id, q.platform, q.difficulty,
           q.video_id, q.start_s, q.end_s, q.options
    from mr_questions q join mr_games g on g.id = q.game_id
    where q.status = 'active'
      and (p_platforms is null or q.platform = any(p_platforms))
      and (p_difficulty is null or q.difficulty = p_difficulty)
      and not (q.id = any(coalesce(p_exclude, '{}')))
    order by q.game_id, random()
  ) x
  order by random()
  limit least(greatest(coalesce(p_limit, 40), 1), 100)
$$;

create or replace function public.clip_sample(
  p_exclude bigint[] default '{}',
  p_limit   int      default 30)
returns table (id bigint, video_id text, start_s numeric, pause_s numeric, end_s numeric,
               title_ar text, correct text, wrong text[], orientation text)
language sql stable security definer set search_path = public as $$
  select x.id, x.video_id, x.start_s, x.pause_s, x.end_s, x.title_ar, x.correct, x.wrong, x.orientation
  from (
    select distinct on (c.video_id) c.*
    from clip_questions c
    where c.status = 'active' and not (c.id = any(coalesce(p_exclude, '{}')))
    order by c.video_id, random()
  ) x
  order by random()
  limit least(greatest(coalesce(p_limit, 30), 1), 100)
$$;

-- بلاغ من اللاعب: «غير مناسب» أو «الإجابة غلط» أو «المقطع ما يشتغل»
create or replace function public.report_question(
  p_kind text, p_id bigint, p_reason text, p_reporter text)
returns text language plpgsql security definer set search_path = public as $$
declare thr int; cnt int; today int;
begin
  if p_kind not in ('mr','clip') or p_reason not in ('inappropriate','wrong','broken','other')
     or p_reporter is null or length(p_reporter) not between 8 and 64 then
    return 'invalid';
  end if;
  select count(*) into today from reports
   where reporter = p_reporter and created_at > now() - interval '1 day';
  if today >= 30 then return 'limit'; end if;

  if p_kind = 'mr' and not exists (select 1 from mr_questions where id = p_id) then return 'invalid'; end if;
  if p_kind = 'clip' and not exists (select 1 from clip_questions where id = p_id) then return 'invalid'; end if;

  insert into reports(kind, question_id, reason, reporter)
  values (p_kind, p_id, p_reason, p_reporter) on conflict do nothing;

  select coalesce((value #>> '{}')::int, 3) into thr from settings where key = 'report_threshold';
  thr := coalesce(thr, 3);
  select count(distinct reporter) into cnt from reports
   where kind = p_kind and question_id = p_id and reason = p_reason;

  if p_kind = 'mr' then
    update mr_questions set reports = (select count(distinct reporter) from reports where kind='mr' and question_id=p_id),
      -- «ما يشتغل»: نخلي الفاحص اليومي يعيد التحقق منه أول شي
      last_checked_at = case when p_reason = 'broken' then null else last_checked_at end,
      status = case when cnt >= thr then 'disabled' else status end,
      disabled_reason = case when cnt >= thr then 'reports:' || p_reason else disabled_reason end
    where id = p_id;
  else
    update clip_questions set reports = (select count(distinct reporter) from reports where kind='clip' and question_id=p_id),
      last_checked_at = case when p_reason = 'broken' then null else last_checked_at end,
      status = case when cnt >= thr then 'disabled' else status end,
      disabled_reason = case when cnt >= thr then 'reports:' || p_reason else disabled_reason end
    where id = p_id;
  end if;
  return 'ok';
end $$;

-- أرقام سريعة (عدد الأسئلة لكل جيل ولكل مستوى)
create or replace function public.auto_stats()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'mr', coalesce((select jsonb_object_agg(platform, n) from
            (select platform, count(distinct game_id) n from mr_questions where status='active' group by platform) a), '{}'),
    'mr_by_difficulty', coalesce((select jsonb_object_agg(difficulty, n) from
            (select difficulty, count(*) n from mr_questions where status='active' group by difficulty) b), '{}'),
    'clips', (select count(*) from clip_questions where status='active'),
    'clip_videos', coalesce((select jsonb_object_agg(state, n) from
            (select state, count(*) n from clip_videos group by state) c), '{}'),
    'updated', now())
$$;

do $$ begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function public.mr_sample(text[], text, bigint[], int)    to anon, authenticated;
    grant execute on function public.clip_sample(bigint[], int)                to anon, authenticated;
    grant execute on function public.report_question(text, bigint, text, text) to anon, authenticated;
    grant execute on function public.auto_stats()                              to anon, authenticated;
  end if;
end $$;
