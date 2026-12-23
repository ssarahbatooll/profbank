-- Question editor revision history (pb_items remains published copy; CSV untouched).

begin;

alter table public.pb_items
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.pb_item_revisions (
  id uuid primary key default gen_random_uuid(),
  item_id text not null references public.pb_items (id) on delete cascade,
  editor_id uuid references public.pb_users (id) on delete set null,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists pb_item_revisions_item on public.pb_item_revisions (item_id, created_at desc);

alter table public.pb_item_revisions enable row level security;
revoke all on public.pb_item_revisions from public, anon, authenticated;
grant all on public.pb_item_revisions to service_role;

commit;