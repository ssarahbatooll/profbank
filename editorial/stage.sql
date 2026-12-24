\set ON_ERROR_STOP on
begin;
create schema if not exists lockindoc_private;
revoke all on schema lockindoc_private from public,anon,authenticated;
create table if not exists lockindoc_private.source_questions(
 id text primary key, queue text not null check(queue in ('Repair','Inspect','Clinical review')),
 payload jsonb not null, imported_at timestamptz default now(),
 check (payload->>'id'=id and payload->>'queue'=queue));
alter table lockindoc_private.source_questions enable row level security;
revoke all on lockindoc_private.source_questions from public,anon,authenticated;
create temporary table incoming(id text primary key,queue text not null,payload jsonb not null) on commit drop;
\copy incoming from 'private/stage.csv' with (format csv,header true)
do $$
begin
 if (select count(*) from incoming)<>5410 or exists(select from incoming where payload->>'master_sha256' is distinct from '4b8c6b08c5a9f740f2b07e6dc8085f369d3048cf98739b63faed1e7d14c5b8d2' or payload->'source'->>'id' is distinct from id) then raise exception 'Unexpected master'; end if;
 if exists(select from incoming i join lockindoc_private.source_questions s using(id) where i.payload is distinct from s.payload or i.queue<>s.queue) then raise exception 'Existing row differs. Resolve version before import.'; end if;
end $$;
insert into lockindoc_private.source_questions(id,queue,payload) select * from incoming on conflict(id) do nothing;
select queue,count(*) from lockindoc_private.source_questions group by queue;
commit;
