-- Administration portal: audit, settings, reports, announcements, payment orders.

begin;

alter table public.pb_users
  add column if not exists email text,
  add column if not exists last_login_at timestamptz,
  add column if not exists last_active_at timestamptz,
  add column if not exists must_change_password boolean not null default false,
  add column if not exists subscription_note text;

create table if not exists public.pb_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.pb_users on delete set null,
  actor_role text,
  action text not null,
  target_type text,
  target_id text,
  previous_value jsonb,
  new_value jsonb,
  reason text,
  request_id text,
  created_at timestamptz not null default now()
);

create index if not exists pb_audit_log_created on public.pb_audit_log (created_at desc);
create index if not exists pb_audit_log_actor on public.pb_audit_log (actor_id, created_at desc);

create table if not exists public.pb_admin_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users on delete cascade,
  author_id uuid references public.pb_users on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.pb_users on delete set null
);

insert into public.pb_platform_settings (key, value)
values
  ('pricing', '{"standard_intro_pkr":1000,"medai_intro_pkr":2500,"standard_renewal_pkr":null,"medai_renewal_pkr":null}'::jsonb),
  ('medai', '{"enabled":true,"global_budget_usd_micro":5000000,"per_user_monthly_requests":100,"paused":false}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.pb_question_reports (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.pb_users on delete set null,
  question_id text not null,
  question_version int,
  category text not null check (
    category in (
      'incorrect_answer',
      'incorrect_explanation',
      'typo',
      'missing_option',
      'missing_image',
      'outdated',
      'ambiguous',
      'technical',
      'other'
    )
  ),
  comment text,
  status text not null default 'new' check (
    status in ('new', 'under_review', 'awaiting_correction', 'corrected', 'resolved', 'dismissed')
  ),
  assigned_to uuid references public.pb_users on delete set null,
  resolution_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists pb_question_reports_status on public.pb_question_reports (status, created_at desc);

create table if not exists public.pb_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  audience text not null default 'all',
  status text not null default 'draft' check (status in ('draft', 'scheduled', 'published', 'unpublished')),
  priority int not null default 0,
  dismissible boolean not null default true,
  publish_at timestamptz,
  expires_at timestamptz,
  author_id uuid references public.pb_users on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pb_payment_orders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.pb_users on delete set null,
  plan text not null check (plan in ('standard', 'medai')),
  expected_amount_pkr int not null,
  paid_amount_pkr int,
  merchant_txn_id text,
  provider_status text not null default 'pending' check (
    provider_status in ('pending', 'processing', 'successful', 'failed', 'cancelled', 'refunded', 'under_review')
  ),
  verification_status text not null default 'pending' check (
    verification_status in ('pending', 'verified', 'rejected')
  ),
  verified_by uuid references public.pb_users on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  unique (merchant_txn_id)
);

create table if not exists public.pb_support_tickets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.pb_users on delete set null,
  subject text not null,
  body text not null,
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pb_review_queue (
  source_id text primary key,
  category text not null check (category in ('structural', 'inspection', 'clinical')),
  status text not null default 'pending' check (
    status in ('pending', 'in_review', 'resolved', 'skipped')
  ),
  notes text,
  updated_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array[
    'pb_audit_log',
    'pb_admin_notes',
    'pb_platform_settings',
    'pb_question_reports',
    'pb_announcements',
    'pb_payment_orders',
    'pb_support_tickets',
    'pb_review_queue'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

commit;