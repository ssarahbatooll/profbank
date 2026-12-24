-- LockinDoc pilot schema + session generation (run once on dedicated Supabase project).
-- Compatible with legacy web/api/study.js. See db/setup.sql lineage.

begin;

create table if not exists public.pb_users (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  full_name text,
  college text not null check (college in ('DIMC', 'DMC')),
  exam date not null,
  role text not null default 'student' check (role in ('student', 'admin', 'superadmin')),
  blocked boolean not null default false,
  plan text not null default 'demo' check (plan in ('demo', 'standard', 'medai')),
  expires timestamptz,
  rev integer not null default 0,
  progress jsonb not null default '{}',
  session_generation bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pb_items (
  id text primary key,
  subject text not null,
  topic text not null,
  stem text not null,
  choices text[] not null,
  answer int not null,
  why text not null,
  ref text not null,
  active boolean not null default false,
  demo boolean not null default false,
  check (
    cardinality(choices) between 3 and 5
    and answer >= 0
    and answer < cardinality(choices)
  )
);

create table if not exists public.pb_posts (
  id uuid primary key default gen_random_uuid(),
  author uuid references public.pb_users,
  username text,
  body text not null,
  parent uuid references public.pb_posts on delete cascade,
  created timestamptz not null default now()
);

create table if not exists public.pb_payments (
  receipt text primary key,
  student uuid references public.pb_users,
  verified_by uuid references public.pb_users,
  amount integer,
  plan text,
  created timestamptz not null default now()
);

create table if not exists public.pb_usage (
  id uuid primary key default gen_random_uuid(),
  student uuid references public.pb_users,
  created timestamptz not null default now(),
  micro_usd int not null default 1500
);

create index if not exists pb_usage_student_created on public.pb_usage (student, created desc);
create index if not exists pb_posts_created on public.pb_posts (created desc);
create index if not exists pb_items_active_demo on public.pb_items (active, demo) where active = true;

do $$
declare t text;
begin
  foreach t in array array['pb_users', 'pb_items', 'pb_posts', 'pb_payments', 'pb_usage'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

-- Single active session: increment on each successful sign-in (server-side only).
create or replace function public.pb_start_session(uid uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare gen bigint;
begin
  update public.pb_users
  set session_generation = session_generation + 1,
      updated_at = now()
  where id = uid
  returning session_generation into gen;
  if gen is null then
    raise exception 'Profile missing';
  end if;
  return gen;
end;
$$;

create or replace function public.pb_check_session(uid uuid, expected bigint)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select session_generation = expected from public.pb_users where id = uid;
$$;

revoke execute on function public.pb_start_session(uuid), public.pb_check_session(uuid, bigint)
  from public, anon, authenticated;
grant execute on function public.pb_start_session(uuid), public.pb_check_session(uuid, bigint)
  to service_role;

-- Existing pilot RPCs (from setup.sql)
create or replace function public.pb_reserve(uid uuid) returns uuid
language plpgsql
as $$
declare ticket uuid;
begin
  perform pg_advisory_xact_lock(51012);
  if (
    select coalesce(sum(micro_usd), 0) from public.pb_usage
  ) > 4998500
  or (
    select count(*) from public.pb_usage
    where student = uid and created > now() - interval '30 days'
  ) >= 100
  or exists (
    select from public.pb_usage
    where student = uid and created > now() - interval '4 seconds'
  ) then
    return null;
  end if;
  insert into public.pb_usage (student) values (uid) returning id into ticket;
  return ticket;
end;
$$;

create or replace function public.pb_pay(
  uid uuid,
  operator_id uuid,
  txn text,
  tier text,
  pkr int,
  renewal int
) returns void
language plpgsql
as $$
declare due int;
begin
  if not exists (
    select from public.pb_users
    where id = operator_id and role = 'superadmin' and not blocked
  ) or tier not in ('standard', 'medai') then
    raise exception 'Access';
  end if;
  perform from public.pb_users where id = uid for update;
  due := case
    when exists (select from public.pb_payments where student = uid) then renewal
    when tier = 'standard' then 1000
    else 2500
  end;
  if due is null or due <= 0 or pkr is distinct from due or trim(txn) = '' then
    raise exception 'Amount or receipt';
  end if;
  insert into public.pb_payments (receipt, student, verified_by, amount, plan)
  values (upper(trim(txn)), uid, operator_id, pkr, tier);
  update public.pb_users
  set plan = tier,
      expires = greatest(now(), coalesce(expires, now())) + interval '1 month'
  where id = uid
    and (expires is null or expires <= now() or plan = tier);
  if not found then
    raise exception 'Active plan change';
  end if;
end;
$$;

revoke execute on function public.pb_reserve(uuid), public.pb_pay(uuid, uuid, text, text, int, int)
  from public, anon, authenticated;
grant execute on function public.pb_reserve(uuid), public.pb_pay(uuid, uuid, text, text, int, int)
  to service_role;

create or replace function public.pb_register() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.raw_user_meta_data ->> 'username') is null
    or (new.raw_user_meta_data ->> 'username') !~ '^[a-z0-9_]{3,24}$'
    or (new.raw_user_meta_data ->> 'college') is null then
    raise exception 'Invalid profile';
  end if;
  insert into public.pb_users (id, username, full_name, college, exam)
  values (
    new.id,
    new.raw_user_meta_data ->> 'username',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'college',
    (new.raw_user_meta_data ->> 'exam')::date
  );
  return new;
end;
$$;

drop trigger if exists pb_register on auth.users;
create trigger pb_register
  after insert on auth.users
  for each row execute function public.pb_register();

commit;-- Private source preservation + published question versions (not exposed to clients).

begin;

create table if not exists public.pb_source_records (
  source_id text primary key,
  subject text,
  book text,
  topic text,
  pdf_file text,
  pdf_page text,
  stem text,
  options_json text,
  possible_key text,
  explanation text,
  reference text,
  flags text,
  needs_review text,
  raw_ocr text,
  import_batch uuid,
  imported_at timestamptz not null default now()
);

create table if not exists public.pb_import_batches (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  master_sha256 text not null,
  row_count int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_question_versions (
  id text primary key,
  source_id text not null references public.pb_source_records (source_id),
  version int not null,
  subject text not null,
  topic text not null,
  stem text not null,
  choices text[] not null,
  answer int not null,
  why text not null,
  ref text not null,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'review', 'approved', 'published', 'retired')),
  reviewer text,
  reviewed_at timestamptz,
  demo boolean not null default false,
  unique (source_id, version)
);

alter table public.pb_source_records enable row level security;
alter table public.pb_import_batches enable row level security;
alter table public.pb_question_versions enable row level security;
revoke all on public.pb_source_records, public.pb_import_batches, public.pb_question_versions
  from public, anon, authenticated;
grant all on public.pb_source_records, public.pb_import_batches, public.pb_question_versions
  to service_role;

commit;-- Incremental progress (alongside legacy jsonb until cutover).

begin;

create table if not exists public.pb_test_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  mode text not null check (mode in ('tutor', 'timed')),
  status text not null default 'active' check (status in ('active', 'suspended', 'completed', 'expired')),
  subject_filter text,
  topic_filter text,
  pool_filter text,
  question_count int not null,
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  completed_at timestamptz,
  rev integer not null default 0
);

create table if not exists public.pb_test_session_questions (
  session_id uuid not null references public.pb_test_sessions (id) on delete cascade,
  position int not null,
  item_id text not null,
  item_version_id text,
  option_order int[] not null default '{}',
  primary key (session_id, position)
);

create table if not exists public.pb_test_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.pb_test_sessions (id) on delete cascade,
  mutation_id uuid not null unique,
  item_id text not null,
  position int not null,
  pick int not null,
  is_correct boolean,
  answered_at timestamptz not null default now()
);

create index if not exists pb_test_sessions_student on public.pb_test_sessions (student_id, started_at desc);
create index if not exists pb_test_answers_session on public.pb_test_answers (session_id, position);

alter table public.pb_test_sessions enable row level security;
alter table public.pb_test_session_questions enable row level security;
alter table public.pb_test_answers enable row level security;
revoke all on public.pb_test_sessions, public.pb_test_session_questions, public.pb_test_answers
  from public, anon, authenticated;
grant all on public.pb_test_sessions, public.pb_test_session_questions, public.pb_test_answers
  to service_role;

commit;-- Optional: mirror engine.js demo questions in pb_items (inactive for paid bank; demo= true).
insert into public.pb_items (id, subject, topic, stem, choices, answer, why, ref, active, demo)
values
  ('demo-0', 'Research methods', 'Study design',
   'Which design starts with cases and controls and looks back at exposure?',
   array['Cohort', 'Case-control', 'Randomised trial'],
   1,
   'Participants are selected by outcome. Their exposure histories are then compared.',
   'LockinDoc demo', true, true),
  ('demo-1', 'Research methods', 'Statistics',
   'Which measure is the middle value of an ordered list of five observations?',
   array['Median', 'Range', 'Mean'],
   0,
   'The median is the third observation when five observations are sorted.',
   'LockinDoc demo', true, true),
  ('demo-2', 'Research methods', 'Screening',
   'Of 100 people with a condition, 85 test positive. What is the sensitivity?',
   array['15%', '50%', '85%'],
   2,
   'Sensitivity is true positives divided by everyone with the condition.',
   'LockinDoc demo', true, true),
  ('demo-3', 'Research methods', 'Screening',
   'Of 200 people without a condition, 180 test negative. What is the specificity?',
   array['90%', '10%', '80%'],
   0,
   'Divide true negatives by all people without the condition.',
   'LockinDoc demo', true, true),
  ('demo-4', 'Research methods', 'Statistics',
   'A sample has values 2, 3 and 10. What is the arithmetic mean?',
   array['3', '5', '8'],
   1,
   'Add the three values and divide 15 by three.',
   'LockinDoc demo', true, true)
on conflict (id) do nothing;