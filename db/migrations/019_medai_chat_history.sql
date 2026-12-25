-- Per-user Dr Cat chat history. Service role only; students never read another account.

begin;

create table if not exists public.pb_medai_threads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.pb_users (id) on delete cascade,
  question_id text,
  title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists pb_medai_threads_user_question
  on public.pb_medai_threads (user_id, question_id)
  where question_id is not null;

create unique index if not exists pb_medai_threads_user_general
  on public.pb_medai_threads (user_id)
  where question_id is null;

create index if not exists pb_medai_threads_user_updated
  on public.pb_medai_threads (user_id, updated_at desc);

create table if not exists public.pb_medai_messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.pb_medai_threads (id) on delete cascade,
  user_id uuid not null references public.pb_users (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  mode text,
  created_at timestamptz not null default now()
);

create index if not exists pb_medai_messages_thread_created
  on public.pb_medai_messages (thread_id, created_at);

create index if not exists pb_medai_messages_user_created
  on public.pb_medai_messages (user_id, created_at desc);

alter table public.pb_medai_threads enable row level security;
alter table public.pb_medai_messages enable row level security;
revoke all on public.pb_medai_threads, public.pb_medai_messages from public, anon, authenticated;
grant all on public.pb_medai_threads, public.pb_medai_messages to service_role;

commit;
