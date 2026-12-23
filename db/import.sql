\set ON_ERROR_STOP on
begin;
create temporary table approved(id text,subject text,topic text,stem text,opts jsonb,answer int,why text,ref text,demo boolean) on commit drop;
\copy approved from 'approved.csv' with (format csv)
insert into public.pb_items(id,subject,topic,stem,choices,answer,why,ref,demo)
select id,subject,topic,stem,array(select jsonb_array_elements_text(opts)),answer,why,ref,demo from approved;
commit;
