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

commit;