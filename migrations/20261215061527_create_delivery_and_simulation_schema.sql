-- create delivery and simulation schema

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  owner_id text references auth."user"(id) on delete set null,
  status text not null check (status in ('paid', 'processing', 'packed', 'in_transit', 'out_for_delivery', 'delivered', 'delayed', 'failed')),
  eta_at timestamptz,
  estimated_days integer not null default 4 check (estimated_days > 0),
  elapsed_days integer not null default 0,
  last_transition_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.delivery_events (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references public.deliveries(id) on delete cascade,
  owner_id text references auth."user"(id) on delete set null,
  status text not null,
  title_es text not null,
  title_en text not null,
  detail_es text,
  detail_en text,
  simulated boolean not null default false,
  occurred_at timestamptz not null default now(),
  sequence_no integer not null
);

create table public.simulation_clocks (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null unique references auth."user"(id) on delete cascade,
  simulated_at timestamptz not null default now(),
  speed_multiplier integer not null default 1 check (speed_multiplier in (1, 2)),
  running boolean not null default true,
  random_seed bigint not null,
  last_real_tick_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.simulation_events (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null references auth."user"(id) on delete cascade,
  entity_type text not null check (entity_type in ('order', 'delivery', 'membership', 'wallet', 'clock')),
  entity_id uuid,
  event_type text not null,
  from_time timestamptz not null,
  to_time timestamptz not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index delivery_events_delivery_idx on public.delivery_events (delivery_id, sequence_no);
create index deliveries_owner_idx on public.deliveries (owner_id, updated_at desc);
create index simulation_events_owner_idx on public.simulation_events (owner_id, created_at desc);

alter table public.deliveries enable row level security;
alter table public.delivery_events enable row level security;
alter table public.simulation_clocks enable row level security;
alter table public.simulation_events enable row level security;

create policy "deliveries_select_own" on public.deliveries for select to authenticated using ((select auth.uid()) = owner_id);
create policy "delivery_events_select_own" on public.delivery_events for select to authenticated using ((select auth.uid()) = owner_id);
create policy "simulation_clocks_select_own" on public.simulation_clocks for select to authenticated using ((select auth.uid()) = owner_id);
create policy "simulation_events_select_own" on public.simulation_events for select to authenticated using ((select auth.uid()) = owner_id);

grant select on public.deliveries to authenticated;
grant select on public.delivery_events to authenticated;
grant select on public.simulation_clocks to authenticated;
grant select on public.simulation_events to authenticated;
