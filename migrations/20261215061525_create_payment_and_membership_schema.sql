-- create payment and membership schema

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null check (provider in ('placetopay_webcheckout', 'placetopay_gateway', 'simulated')),
  flow text not null,
  idempotency_key text not null unique,
  merchant_reference text not null,
  request_id bigint,
  internal_reference bigint,
  status text not null check (status in ('created', 'pending', 'approved', 'rejected', 'failed', 'cancelled', 'refunded')),
  reason text,
  provider_message text,
  amount_minor bigint not null check (amount_minor >= 0),
  currency char(3) not null,
  authorization_code text,
  receipt text,
  redacted_response jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.payment_events (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id) on delete cascade,
  event_type text not null,
  previous_status text,
  next_status text not null,
  source text not null check (source in ('request', 'redirect', 'webhook', 'query', 'simulation', 'operator')),
  payload jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_key text not null unique,
  product text not null check (product in ('webcheckout', 'gateway')),
  owner_id text references auth."user"(id) on delete set null,
  payment_id uuid references public.payments(id) on delete set null,
  signature_valid boolean not null,
  payload jsonb not null,
  processed boolean not null default false,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.wallet_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null references auth."user"(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  entry_type text not null check (entry_type in ('credit', 'debit', 'refund', 'simulation_refund')),
  amount_minor bigint not null,
  currency char(3) not null default 'COP',
  balance_after_minor bigint not null,
  unique_key text not null unique,
  description_es text not null,
  description_en text not null,
  created_at timestamptz not null default now()
);

create table public.membership_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name_es text not null,
  name_en text not null,
  description_es text not null,
  description_en text not null,
  price_minor bigint not null check (price_minor > 0),
  currency char(3) not null default 'COP',
  interval_months integer not null default 1 check (interval_months > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null unique references auth."user"(id) on delete cascade,
  plan_id uuid not null references public.membership_plans(id),
  status text not null check (status in ('pending', 'active', 'past_due', 'cancelled', 'expired')),
  provider_token_reference text,
  starts_at timestamptz,
  renews_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.membership_invoices (
  id uuid primary key default gen_random_uuid(),
  membership_id uuid not null references public.memberships(id) on delete cascade,
  payment_id uuid references public.payments(id) on delete set null,
  owner_id text not null references auth."user"(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  amount_minor bigint not null check (amount_minor > 0),
  currency char(3) not null,
  status text not null check (status in ('scheduled', 'pending', 'paid', 'failed', 'cancelled')),
  simulated boolean not null default false,
  created_at timestamptz not null default now()
);

create index payments_order_idx on public.payments (order_id, created_at desc);
create index payments_provider_refs_idx on public.payments (request_id, internal_reference);
create index payment_events_payment_idx on public.payment_events (payment_id, occurred_at);
create index webhook_events_payment_idx on public.webhook_events (payment_id);
create index wallet_entries_owner_idx on public.wallet_entries (owner_id, created_at desc);
create index membership_invoices_owner_idx on public.membership_invoices (owner_id, created_at desc);

alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.webhook_events enable row level security;
alter table public.wallet_entries enable row level security;
alter table public.membership_plans enable row level security;
alter table public.memberships enable row level security;
alter table public.membership_invoices enable row level security;

create policy "payments_select_own" on public.payments for select to authenticated using (
  exists (select 1 from public.orders where orders.id = order_id and orders.owner_id = (select auth.uid()))
);
create policy "payment_events_select_own" on public.payment_events for select to authenticated using (
  exists (
    select 1 from public.payments
    join public.orders on orders.id = payments.order_id
    where payments.id = payment_id and orders.owner_id = (select auth.uid())
  )
);
create policy "webhook_events_select_own" on public.webhook_events for select to authenticated using (owner_id = (select auth.uid()));
create policy "wallet_entries_select_own" on public.wallet_entries for select to authenticated using ((select auth.uid()) = owner_id);
create policy "membership_plans_public_read" on public.membership_plans for select to anon, authenticated using (active = true);
create policy "memberships_select_own" on public.memberships for select to authenticated using ((select auth.uid()) = owner_id);
create policy "membership_invoices_select_own" on public.membership_invoices for select to authenticated using ((select auth.uid()) = owner_id);

grant select on public.payments to authenticated;
grant select on public.payment_events to authenticated;
grant select on public.webhook_events to authenticated;
grant select on public.wallet_entries to authenticated;
grant select on public.membership_plans to anon, authenticated;
grant select on public.memberships to authenticated;
grant select on public.membership_invoices to authenticated;
