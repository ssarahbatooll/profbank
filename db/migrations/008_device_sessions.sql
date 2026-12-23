-- Multi-device sessions: each sign-in issues a revocable device session (not single-active).

begin;

create table if not exists public.pb_device_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.pb_users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  user_agent text,
  label text
);

create index if not exists pb_device_sessions_user_active
  on public.pb_device_sessions (user_id)
  where revoked_at is null;

create index if not exists pb_device_sessions_expires
  on public.pb_device_sessions (expires_at)
  where revoked_at is null;

alter table public.pb_device_sessions enable row level security;
revoke all on public.pb_device_sessions from public, anon, authenticated;
grant all on public.pb_device_sessions to service_role;

create or replace function public.pb_create_device_session(
  uid uuid,
  agent text default null,
  ttl_days int default 30
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare sid uuid;
begin
  insert into public.pb_device_sessions (user_id, expires_at, user_agent)
  values (uid, now() + make_interval(days => greatest(1, ttl_days)), nullif(trim(agent), ''))
  returning id into sid;
  if sid is null then
    raise exception 'Profile missing';
  end if;
  return sid;
end;
$$;

create or replace function public.pb_validate_device_session(uid uuid, sid uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.pb_device_sessions d
    join public.pb_users u on u.id = d.user_id
    where d.id = sid
      and d.user_id = uid
      and d.revoked_at is null
      and d.expires_at > now()
      and u.blocked is not true
  );
$$;

create or replace function public.pb_touch_device_session(sid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.pb_device_sessions
  set last_seen_at = now()
  where id = sid and revoked_at is null and expires_at > now();
end;
$$;

create or replace function public.pb_revoke_device_session(uid uuid, sid uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.pb_device_sessions
  set revoked_at = now()
  where id = sid and user_id = uid and revoked_at is null;
  return found;
end;
$$;

create or replace function public.pb_revoke_all_device_sessions(uid uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare n int;
begin
  update public.pb_device_sessions
  set revoked_at = now()
  where user_id = uid and revoked_at is null;
  get diagnostics n = row_count;
  update public.pb_users
  set session_generation = session_generation + 1,
      updated_at = now()
  where id = uid;
  return n;
end;
$$;

-- Stop invalidating other devices: sign-in no longer bumps session_generation.
create or replace function public.pb_start_session(uid uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare gen bigint;
begin
  update public.pb_users
  set updated_at = now()
  where id = uid
  returning session_generation into gen;
  if gen is null then
    raise exception 'Profile missing';
  end if;
  return gen;
end;
$$;

revoke execute on function public.pb_create_device_session(uuid, text, int),
  public.pb_validate_device_session(uuid, uuid),
  public.pb_touch_device_session(uuid),
  public.pb_revoke_device_session(uuid, uuid),
  public.pb_revoke_all_device_sessions(uuid)
  from public, anon, authenticated;
grant execute on function public.pb_create_device_session(uuid, text, int),
  public.pb_validate_device_session(uuid, uuid),
  public.pb_touch_device_session(uuid),
  public.pb_revoke_device_session(uuid, uuid),
  public.pb_revoke_all_device_sessions(uuid)
  to service_role;

commit;