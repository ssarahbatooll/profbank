-- Private source preservation + published question versions (not exposed to clients).

begin;

create table if not exists public.pb_source_records (
  source_id text primary key,
  subject text,
  book text,
  topic text,
  pdf_file text,
  pdf_page text,
  stem text,
  options_json text,
  possible_key text,
  explanation text,
  reference text,
  flags text,
  needs_review text,
  raw_ocr text,
  import_batch uuid,
  imported_at timestamptz not null default now()
);

create table if not exists public.pb_import_batches (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  master_sha256 text not null,
  row_count int not null,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_question_versions (
  id text primary key,
  source_id text not null references public.pb_source_records (source_id),
  version int not null,
  subject text not null,
  topic text not null,
  stem text not null,
  choices text[] not null,
  answer int not null,
  why text not null,
  ref text not null,
  publication_status text not null default 'draft'
    check (publication_status in ('draft', 'review', 'approved', 'published', 'retired')),
  reviewer text,
  reviewed_at timestamptz,
  demo boolean not null default false,
  unique (source_id, version)
);

alter table public.pb_source_records enable row level security;
alter table public.pb_import_batches enable row level security;
alter table public.pb_question_versions enable row level security;
revoke all on public.pb_source_records, public.pb_import_batches, public.pb_question_versions
  from public, anon, authenticated;
grant all on public.pb_source_records, public.pb_import_batches, public.pb_question_versions
  to service_role;

commit;