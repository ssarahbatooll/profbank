-- Per-module continuous practice position. JSON progress.modules remains the
-- application source of truth until a later cutover; this table is a scoped copy.

begin;

create table if not exists public.pb_module_progress (
  student_id uuid not null references public.pb_users (id) on delete cascade,
  subject text not null,
  question_ids text[] not null default '{}',
  position int not null default 0,
  latest jsonb not null default '{}'::jsonb,
  attempts jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (student_id, subject)
);

create index if not exists pb_module_progress_student
  on public.pb_module_progress (student_id, updated_at desc);

alter table public.pb_module_progress enable row level security;
revoke all on public.pb_module_progress from public, anon, authenticated;
grant all on public.pb_module_progress to service_role;

commit;