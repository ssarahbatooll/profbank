-- Gateway-independent billing, subscriptions, promotions (amounts in paisa for PKR).
begin;

create table if not exists public.pb_subscription_plans (
  code text primary key check (code in ('standard', 'medai')),
  display_name text not null,
  description text,
  medai_included boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.pb_subscription_plans (code, display_name, description, medai_included)
values
  ('standard', 'LockinDoc Standard', 'Full MCQ bank without paid MedAI', false),
  ('medai', 'LockinDoc + MedAI', 'Full MCQ bank with question MedAI', true)
on conflict (code) do nothing;

create table if not exists public.pb_plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_code text not null references public.pb_subscription_plans (code) on delete cascade,
  currency text not null default 'PKR' check (currency = 'PKR'),
  amount_paisa bigint not null check (amount_paisa > 0),
  billing_period_months int not null default 1 check (billing_period_months > 0),
  effective_from timestamptz not null default now(),
  effective_until timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_plan_prices_plan_effective
  on public.pb_plan_prices (plan_code, effective_from desc);

create table if not exists public.pb_promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  plan_code text not null references public.pb_subscription_plans (code),
  label text not null,
  amount_paisa bigint not null check (amount_paisa > 0),
  max_redemptions_per_user int not null default 1,
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.pb_promotions (code, plan_code, label, amount_paisa, max_redemptions_per_user)
values
  ('intro_standard', 'standard', 'First month introductory', 100000, 1),
  ('intro_medai', 'medai', 'First month introductory', 250000, 1)
on conflict (code) do nothing;

create table if not exists public.pb_promotion_redemptions (
  id uuid primary key default gen_random_uuid(),
  promotion_id uuid not null references public.pb_promotions (id),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  order_id uuid,
  redeemed_at timestamptz not null default now(),
  unique (promotion_id, student_id, order_id)
);

create index if not exists idx_promo_redemptions_student
  on public.pb_promotion_redemptions (student_id);

create table if not exists public.pb_subscriptions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  plan_code text not null references public.pb_subscription_plans (code),
  status text not null default 'pending' check (
    status in ('trial', 'pending', 'active', 'past_due', 'expired', 'cancelled', 'suspended')
  ),
  current_period_start timestamptz,
  current_period_end timestamptz,
  renewal_at timestamptz,
  payment_provider text,
  external_subscription_id text,
  auto_renew boolean not null default false,
  cancelled_at timestamptz,
  cancel_reason text,
  current_price_paisa bigint,
  currency text not null default 'PKR',
  pending_downgrade_plan text references public.pb_subscription_plans (code),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscriptions_student_status
  on public.pb_subscriptions (student_id, status);

create index if not exists idx_subscriptions_period_end
  on public.pb_subscriptions (current_period_end)
  where status = 'active';

create table if not exists public.pb_subscription_events (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references public.pb_subscriptions (id) on delete cascade,
  event_type text not null,
  payload jsonb not null default '{}'::jsonb,
  actor_id uuid references public.pb_users (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_subscription_events_sub
  on public.pb_subscription_events (subscription_id, created_at desc);

-- Extend payment orders (legacy columns retained)
alter table public.pb_payment_orders
  add column if not exists order_reference text unique,
  add column if not exists amount_paisa bigint,
  add column if not exists currency text default 'PKR',
  add column if not exists idempotency_key text unique,
  add column if not exists payment_method_code text,
  add column if not exists provider_code text default 'manual',
  add column if not exists promotion_id uuid references public.pb_promotions (id),
  add column if not exists renewal_order boolean not null default false,
  add column if not exists metadata jsonb not null default '{}'::jsonb;

create index if not exists idx_payment_orders_student_created
  on public.pb_payment_orders (student_id, created_at desc);

create table if not exists public.pb_payment_providers (
  code text primary key,
  display_name text not null,
  integration_status text not null default 'not_connected' check (
    integration_status in ('not_connected', 'sandbox', 'production', 'disabled')
  ),
  supports_recurring boolean not null default false,
  supports_refunds boolean not null default false,
  capabilities jsonb not null default '{}'::jsonb,
  last_webhook_at timestamptz,
  updated_at timestamptz not null default now()
);

insert into public.pb_payment_providers (code, display_name, integration_status, supports_recurring)
values
  ('manual', 'Manual bank / wallet verification', 'production', false),
  ('mock', 'Development mock (non-production)', 'sandbox', false)
on conflict (code) do nothing;

create table if not exists public.pb_payment_methods (
  code text primary key,
  display_name text not null,
  provider_code text references public.pb_payment_providers (code),
  enabled boolean not null default false,
  sort_order int not null default 0,
  config jsonb not null default '{}'::jsonb
);

insert into public.pb_payment_methods (code, display_name, provider_code, enabled, sort_order)
values
  ('manual_bank', 'Bank transfer', 'manual', true, 10),
  ('manual_wallet', 'Mobile wallet', 'manual', true, 20),
  ('manual_raast', 'Raast', 'manual', true, 30),
  ('manual_other', 'Other (admin verified)', 'manual', true, 40),
  ('card', 'Debit / credit card', null, false, 50),
  ('mock', 'Mock payment (development only)', 'mock', false, 99)
on conflict (code) do nothing;

create table if not exists public.pb_manual_payment_submissions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.pb_payment_orders (id) on delete cascade,
  student_id uuid not null references public.pb_users (id) on delete cascade,
  transaction_reference text not null,
  payment_method_code text not null references public.pb_payment_methods (code),
  payment_date date not null,
  proof_storage_path text,
  notes text,
  status text not null default 'awaiting_verification' check (
    status in ('awaiting_verification', 'approved', 'rejected', 'superseded')
  ),
  reviewed_by uuid references public.pb_users (id),
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  unique (transaction_reference)
);

create index if not exists idx_manual_submissions_status
  on public.pb_manual_payment_submissions (status, created_at desc);

create table if not exists public.pb_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider_code text not null,
  external_event_id text,
  idempotency_key text unique,
  payload jsonb not null,
  normalized_type text,
  processing_status text not null default 'received' check (
    processing_status in ('received', 'processed', 'ignored', 'failed')
  ),
  order_id uuid references public.pb_payment_orders (id),
  error text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider_code, external_event_id)
);

create table if not exists public.pb_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  student_id uuid not null references public.pb_users (id),
  order_id uuid references public.pb_payment_orders (id),
  subscription_id uuid references public.pb_subscriptions (id),
  amount_paisa bigint not null,
  discount_paisa bigint not null default 0,
  currency text not null default 'PKR',
  status text not null default 'draft' check (
    status in ('draft', 'issued', 'void', 'refunded_partial', 'refunded_full')
  ),
  coverage_start timestamptz,
  coverage_end timestamptz,
  issued_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.pb_invoices (id) on delete cascade,
  description text not null,
  amount_paisa bigint not null,
  quantity int not null default 1
);

create table if not exists public.pb_refunds (
  id uuid primary key default gen_random_uuid(),
  payment_receipt text references public.pb_payments (receipt),
  order_id uuid references public.pb_payment_orders (id),
  amount_paisa bigint not null,
  currency text not null default 'PKR',
  status text not null default 'requested' check (
    status in ('requested', 'processing', 'completed', 'failed', 'cancelled')
  ),
  external_refund_id text,
  reason text,
  recorded_by uuid references public.pb_users (id),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pb_billing_notifications (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  category text not null,
  title text not null,
  body text not null,
  dedupe_key text,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (student_id, dedupe_key)
);

create table if not exists public.pb_medai_usage_reservations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.pb_users (id) on delete cascade,
  question_id text,
  subscription_id uuid references public.pb_subscriptions (id),
  estimated_cost_usd numeric(12, 6) not null default 0,
  status text not null default 'held' check (status in ('held', 'committed', 'released')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_medai_reservations_student
  on public.pb_medai_usage_reservations (student_id, status);

alter table public.pb_usage
  add column if not exists subscription_id uuid references public.pb_subscriptions (id),
  add column if not exists question_id text,
  add column if not exists model_name text,
  add column if not exists input_tokens int,
  add column if not exists output_tokens int,
  add column if not exists estimated_cost_usd numeric(12, 6),
  add column if not exists request_status text;

-- Atomic activation after verified manual / future gateway payment
create or replace function public.pb_billing_activate_paid_period(
  p_student_id uuid,
  p_operator_id uuid,
  p_plan text,
  p_receipt text,
  p_amount_paisa bigint,
  p_order_id uuid default null,
  p_reason text default 'payment_verified'
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  sub_id uuid;
  period_end timestamptz;
  period_start timestamptz;
  amount_pkr int;
begin
  if p_plan not in ('standard', 'medai') then
    raise exception 'invalid_plan';
  end if;
  if trim(p_receipt) = '' then
    raise exception 'invalid_receipt';
  end if;
  amount_pkr := (p_amount_paisa / 100)::int;
  if amount_pkr <= 0 then
    raise exception 'invalid_amount';
  end if;

  perform 1 from public.pb_users where id = p_student_id for update;
  if exists (select 1 from public.pb_payments where receipt = upper(trim(p_receipt))) then
    raise exception 'duplicate_receipt';
  end if;

  insert into public.pb_payments (receipt, student, verified_by, amount, plan)
  values (upper(trim(p_receipt)), p_student_id, p_operator_id, amount_pkr, p_plan);

  select coalesce(
    greatest(now(), s.current_period_end),
    now()
  ) into period_start
  from public.pb_subscriptions s
  where s.student_id = p_student_id
    and s.status in ('active', 'past_due', 'expired')
    and s.current_period_end is not null
  order by s.current_period_end desc
  limit 1;

  if period_start is null then
    period_start := now();
  end if;

  period_end := period_start + interval '1 month';

  select id into sub_id
  from public.pb_subscriptions
  where student_id = p_student_id
    and status in ('active', 'pending', 'past_due')
  order by created_at desc
  limit 1
  for update;

  if sub_id is null then
    insert into public.pb_subscriptions (
      student_id, plan_code, status,
      current_period_start, current_period_end, renewal_at,
      payment_provider, current_price_paisa
    ) values (
      p_student_id, p_plan, 'active',
      period_start, period_end, period_end,
      'manual', p_amount_paisa
    ) returning id into sub_id;
  else
    update public.pb_subscriptions set
      plan_code = p_plan,
      status = 'active',
      current_period_start = period_start,
      current_period_end = period_end,
      renewal_at = period_end,
      current_price_paisa = p_amount_paisa,
      updated_at = now(),
      pending_downgrade_plan = null
    where id = sub_id;
  end if;

  insert into public.pb_subscription_events (subscription_id, event_type, payload, actor_id)
  values (
    sub_id,
    'period_extended',
  jsonb_build_object(
      'receipt', upper(trim(p_receipt)),
      'amount_paisa', p_amount_paisa,
      'order_id', p_order_id,
      'reason', p_reason
    ),
    p_operator_id
  );

  update public.pb_users
  set plan = p_plan,
      expires = period_end
  where id = p_student_id;

  return sub_id;
end;
$$;

revoke all on function public.pb_billing_activate_paid_period(uuid, uuid, text, text, bigint, uuid, text)
  from public, anon, authenticated;
grant execute on function public.pb_billing_activate_paid_period(uuid, uuid, text, text, bigint, uuid, text)
  to service_role;

do $$
declare t text;
begin
  foreach t in array array[
    'pb_subscription_plans',
    'pb_plan_prices',
    'pb_promotions',
    'pb_promotion_redemptions',
    'pb_subscriptions',
    'pb_subscription_events',
    'pb_payment_providers',
    'pb_payment_methods',
    'pb_manual_payment_submissions',
    'pb_payment_webhook_events',
    'pb_invoices',
    'pb_invoice_items',
    'pb_refunds',
    'pb_billing_notifications',
    'pb_medai_usage_reservations'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end $$;

commit;