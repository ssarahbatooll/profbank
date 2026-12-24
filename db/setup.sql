begin;
create table public.pb_users(id uuid primary key references auth.users on delete cascade,username text unique not null,college text check(college in ('DIMC','DMC')),exam date not null, role text default 'student' check(role in ('student','admin','superadmin')),blocked boolean default false,plan text default 'demo' check(plan in ('demo','standard','medai')),expires timestamptz, rev integer default 0, progress jsonb default '{}');
create table public.pb_items(id text primary key, subject text not null,topic text not null,stem text not null,choices text[] not null,answer int not null,why text not null,ref text not null,active boolean default false, demo boolean default false,check(cardinality(choices) between 3 and 5 and answer>=0 and answer<cardinality(choices)));
create table public.pb_posts(id uuid primary key default gen_random_uuid(),author uuid references public.pb_users,username text,body text, parent uuid references public.pb_posts on delete cascade,created timestamptz default now());
create table public.pb_payments(receipt text primary key,student uuid references public.pb_users,verified_by uuid references public.pb_users,amount integer,plan text,created timestamptz default now());
create table public.pb_usage(id uuid primary key default gen_random_uuid(),student uuid references public.pb_users,created timestamptz default now(),micro_usd int default 1500);
create index on public.pb_usage(student,created);
create index on public.pb_posts(created desc);
do $$ declare t text; begin
foreach t in array array['pb_users','pb_items','pb_posts','pb_payments','pb_usage'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from public,anon,authenticated',t);
execute format('grant all on public.%I to service_role',t);
end loop;end $$;
create function public.pb_reserve(uid uuid) returns uuid language plpgsql as $$
declare ticket uuid;
begin
perform pg_advisory_xact_lock(51012);
if (select coalesce(sum(micro_usd),0) from public.pb_usage)>4998500
or (select count(*) from public.pb_usage where student=uid and created>now()-interval '30 days')>=100
or exists(select from public.pb_usage where student=uid and created>now()-interval '4 seconds')
then return null; end if;
insert into public.pb_usage(student) values(uid) returning id into ticket;return ticket;
end $$;
create function public.pb_pay(uid uuid,operator_id uuid,txn text,tier text,pkr int,renewal int) returns void language plpgsql as $$
declare due int;
begin
if not exists(select from public.pb_users where id=operator_id and role='superadmin' and not blocked) or tier not in ('standard','medai') then raise exception 'Access';end if;
perform from public.pb_users where id=uid for update;
due:=case when exists(select from public.pb_payments where student=uid) then renewal when tier='standard' then 1000 else 2500 end;
if due is null or due<=0 or pkr is distinct from due or trim(txn)='' then raise exception 'Amount or receipt';end if;
insert into public.pb_payments(receipt,student,verified_by,amount,plan) values(upper(trim(txn)),uid,operator_id,pkr,tier);
update public.pb_users set plan=tier,expires=greatest(now(),expires)+interval '1 month' where id=uid and (expires is null or expires<=now() or plan=tier);
if not found then raise exception 'Active plan change';end if;
end $$;
revoke execute on function public.pb_reserve(uuid), public.pb_pay(uuid,uuid,text,text,int,int) from public,anon,authenticated;
grant execute on function public.pb_reserve(uuid), public.pb_pay(uuid,uuid,text,text,int,int) to service_role;
commit;

-- Install only on a dedicated LockinDoc project.
create function public.pb_register() returns trigger language plpgsql security definer set search_path='' as $$
begin
if (new.raw_user_meta_data->>'username') is null or (new.raw_user_meta_data->>'username') !~ '^[a-z0-9_]{3,24}$' or (new.raw_user_meta_data->>'college') is null then raise exception 'Invalid profile'; end if;
insert into public.pb_users(id,username,college,exam) values(new.id,new.raw_user_meta_data->>'username',new.raw_user_meta_data->>'college',(new.raw_user_meta_data->>'exam')::date);
return new;
end $$;
create trigger pb_register after insert on auth.users for each row execute function public.pb_register();
