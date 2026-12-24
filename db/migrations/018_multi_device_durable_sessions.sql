-- Allow several signed-in screens at once. Sessions stay valid until explicit logout.

begin;

create or replace function public.pb_create_device_session(
  uid uuid,
  agent text default null,
  ttl_days int default 36500
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare sid uuid;
begin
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
      and u.blocked is not true
  );
$$;

create or replace function public.pb_touch_device_session(sid uuid, ttl_days int default 36500)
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
    and revoked_at is null;
end;
$$;

update public.pb_device_sessions
set expires_at = now() + interval '100 years'
where revoked_at is null;

comment on function public.pb_create_device_session(uuid, text, int) is
  'Issues a device session without revoking other signed-in screens.';

commit;
