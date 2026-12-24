-- Rollback restores the 014 single-active-device create/touch policy.

begin;

create or replace function public.pb_create_device_session(
  uid uuid,
  agent text default null,
  ttl_days int default 90
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare sid uuid;
declare lock_key bigint;
begin
  lock_key := (('x' || left(replace(uid::text, '-', ''), 16))::bit(64))::bigint;
  perform pg_advisory_xact_lock(lock_key);

  update public.pb_device_sessions
  set revoked_at = now()
  where user_id = uid
    and revoked_at is null;

  insert into public.pb_device_sessions (user_id, expires_at, user_agent)
  values (
    uid,
    now() + make_interval(days => greatest(1, ttl_days)),
    nullif(trim(agent), '')
  )
  returning id into sid;

  if sid is null then
    raise exception 'Profile missing';
  end if;

  update public.pb_users
  set session_generation = session_generation + 1,
      updated_at = now()
  where id = uid;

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

create or replace function public.pb_touch_device_session(sid uuid, ttl_days int default 90)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.pb_device_sessions
  set
    last_seen_at = now(),
    expires_at = now() + make_interval(days => greatest(1, ttl_days))
  where id = sid
    and revoked_at is null
    and expires_at > now();
end;
$$;

commit;
