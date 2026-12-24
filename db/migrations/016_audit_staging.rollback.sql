-- Rollback for 016_audit_staging.sql. Does not touch pb_items, progress or source records.

begin;

drop table if exists public.pb_clinical_approvals;
drop table if exists public.pb_question_proposals;
drop table if exists public.pb_audit_queue;
drop table if exists public.pb_audit_batches;

commit;
