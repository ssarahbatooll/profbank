-- Staging-only academic audit metadata. Do not apply to production without owner approval.
-- Live pb_items, student progress and published keys are unchanged by this migration.

begin;

create table if not exists public.pb_audit_batches (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  published_sha256 text,
  unpublished_sha256 text,
  master_sha256 text,
  published_count int not null,
  unpublished_count int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_audit_queue (
  question_id text primary key,
  batch_id uuid references public.pb_audit_batches (id),
  module text not null,
  topic text,
  priority text not null,
  audit_flags text,
  source_needs_review text,
  live_key text,
  source_key text,
  content_sha256 text,
  source_pdf text,
  source_page text,
  review_state text not null default 'queued'
    check (review_state in (
      'queued', 'in_review', 'revision_requested', 'held',
      'clinically_approved', 'quarantined'
    )),
  clinical_status text not null default 'NOT_CLINICALLY_APPROVED',
  reviewer_id uuid,
  reviewed_at timestamptz,
  evidence text,
  provenance text not null default 'audit-2026-12-24',
  updated_at timestamptz not null default now()
);

create table if not exists public.pb_question_proposals (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  version int not null,
  original jsonb not null,
  proposed jsonb not null,
  expected_content_sha256 text,
  action text not null,
  notes text,
  status text not null default 'proposed'
    check (status in ('proposed', 'revision_requested', 'clinically_approved', 'rejected')),
  created_by uuid,
  created_at timestamptz not null default now(),
  unique (question_id, version)
);

create table if not exists public.pb_clinical_approvals (
  id uuid primary key default gen_random_uuid(),
  question_id text not null,
  version int not null,
  reviewer_id uuid not null,
  approved_at timestamptz not null default now(),
  evidence text not null,
  rights_confirmed boolean not null default false,
  unique (question_id, version)
);

create index if not exists pb_audit_queue_priority on public.pb_audit_queue (priority, review_state, module);

alter table public.pb_audit_batches enable row level security;
alter table public.pb_audit_queue enable row level security;
alter table public.pb_question_proposals enable row level security;
alter table public.pb_clinical_approvals enable row level security;
revoke all on public.pb_audit_batches, public.pb_audit_queue, public.pb_question_proposals, public.pb_clinical_approvals
  from public, anon, authenticated;
grant all on public.pb_audit_batches, public.pb_audit_queue, public.pb_question_proposals, public.pb_clinical_approvals
  to service_role;

commit;
