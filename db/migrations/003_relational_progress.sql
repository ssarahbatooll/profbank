-- Incremental progress (alongside legacy jsonb until cutover).

begin;

create table if not exists public.pb_test_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  mode text not null check (mode in ('tutor', 'timed')),
  status text not null default 'active' check (status in ('active', 'suspended', 'completed', 'expired')),
  subject_filter text,
  topic_filter text,
  pool_filter text,
  question_count int not null,
  started_at timestamptz not null default now(),
  deadline_at timestamptz,
  completed_at timestamptz,
  rev integer not null default 0
);

create table if not exists public.pb_test_session_questions (
  session_id uuid not null references public.pb_test_sessions (id) on delete cascade,
  position int not null,
  item_id text not null,
  item_version_id text,
  option_order int[] not null default '{}',
  primary key (session_id, position)
);

create table if not exists public.pb_test_answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.pb_test_sessions (id) on delete cascade,
  mutation_id uuid not null unique,
  item_id text not null,
  position int not null,
  pick int not null,
  is_correct boolean,
  answered_at timestamptz not null default now()
);

create index if not exists pb_test_sessions_student on public.pb_test_sessions (student_id, started_at desc);
create index if not exists pb_test_answers_session on public.pb_test_answers (session_id, position);

alter table public.pb_test_sessions enable row level security;
alter table public.pb_test_session_questions enable row level security;
alter table public.pb_test_answers enable row level security;
revoke all on public.pb_test_sessions, public.pb_test_session_questions, public.pb_test_answers
  from public, anon, authenticated;
grant all on public.pb_test_sessions, public.pb_test_session_questions, public.pb_test_answers
  to service_role;

commit;