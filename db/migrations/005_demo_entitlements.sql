-- Free demo pool, lifetime MedAI trial, analytics events, example library.

begin;

alter table public.pb_users
  add column if not exists demo_medai_used int not null default 0,
  add column if not exists demo_onboarded boolean not null default false;

create table if not exists public.pb_demo_pool (
  question_id text primary key references public.pb_items (id) on delete cascade,
  subject text not null,
  slot int not null default 0,
  guest_visible boolean not null default false,
  active boolean not null default true,
  assigned_at timestamptz not null default now()
);

create table if not exists public.pb_demo_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  user_id uuid references public.pb_users on delete set null,
  guest_key text,
  meta jsonb,
  created_at timestamptz not null default now()
);

create index if not exists pb_demo_events_type_created on public.pb_demo_events (event_type, created_at desc);

create table if not exists public.pb_medai_examples (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  category text not null,
  title text not null,
  body text not null,
  reviewed boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.pb_platform_settings (key, value)
values (
  'demo',
  '{
    "enabled": true,
    "guestEnabled": true,
    "guestQuestionCount": 3,
    "poolSize": 35,
    "medaiLifetimeLimit": 5,
    "bookmarkLimit": 5,
    "noteLimit": 5,
    "flashcardLimit": 5,
    "flashcardDeckLimit": 1,
    "plannerDays": 3,
    "communityAccess": "preview"
  }'::jsonb
)
on conflict (key) do nothing;

alter table public.pb_demo_pool enable row level security;
alter table public.pb_demo_events enable row level security;
alter table public.pb_medai_examples enable row level security;
revoke all on public.pb_demo_pool, public.pb_demo_events, public.pb_medai_examples from public, anon, authenticated;
grant all on public.pb_demo_pool, public.pb_demo_events, public.pb_medai_examples to service_role;

commit;