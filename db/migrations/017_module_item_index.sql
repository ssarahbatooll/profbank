-- Faster module ID listing: active items by subject, ordered by id.
-- Compatibility: additive index only. No row data changes.
-- Rollback: drop index if not exists public.pb_items_active_subject_id;

begin;

create index if not exists pb_items_active_subject_id
  on public.pb_items (subject, id)
  where active = true;

commit;
