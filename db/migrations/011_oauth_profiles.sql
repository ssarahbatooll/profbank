-- Google OAuth: deferred student profile (username/college/exam) via /complete-profile.
begin;

alter table public.pb_users
  add column if not exists profile_complete boolean not null default true;

alter table public.pb_users
  alter column college drop not null,
  alter column exam drop not null;

update public.pb_users set profile_complete = true where profile_complete is distinct from true;

create or replace function public.pb_register() returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  uname text;
  coll text;
  exam_d date;
  full_n text;
begin
  uname := lower(trim(coalesce(new.raw_user_meta_data ->> 'username', '')));
  coll := new.raw_user_meta_data ->> 'college';
  full_n := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'student'), '@', 1)
  );
  begin
    exam_d := (new.raw_user_meta_data ->> 'exam')::date;
  exception when others then
    exam_d := null;
  end;

  if uname ~ '^[a-z0-9_]{3,24}$'
    and coll in ('DIMC', 'DMC')
    and exam_d is not null then
    insert into public.pb_users (id, username, full_name, college, exam, email, profile_complete)
    values (new.id, uname, full_n, coll, exam_d, lower(new.email), true);
  else
    insert into public.pb_users (id, username, full_name, college, exam, email, profile_complete)
    values (
      new.id,
      'u' || substring(replace(new.id::text, '-', '') from 1 for 12),
      full_n,
      null,
      null,
      lower(new.email),
      false
    );
  end if;
  return new;
end;
$$;

commit;