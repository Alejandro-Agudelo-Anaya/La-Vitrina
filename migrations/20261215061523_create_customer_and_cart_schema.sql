-- create customer and cart schema

create table public.profiles (
  owner_id text primary key default auth.uid() references auth."user"(id) on delete cascade,
  username text not null unique,
  first_name text not null,
  last_name text not null,
  document_id text not null,
  phone text not null,
  locale text not null default 'es' check (locale in ('es', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null default auth.uid() references auth."user"(id) on delete cascade,
  label text not null default 'Home',
  line_one text not null,
  line_two text,
  city text not null,
  state_region text not null,
  postal_code text,
  country char(2) not null default 'CO',
  delivery_notes text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  owner_id text references auth."user"(id) on delete cascade,
  guest_handle_hash text unique,
  currency char(3) not null default 'COP',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id is not null or guest_handle_hash is not null)
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0 and quantity <= 20),
  unit_price_minor bigint not null check (unit_price_minor > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  owner_id text references auth."user"(id) on delete set null,
  guest_handle_hash text,
  delivery_address jsonb not null,
  status text not null default 'created' check (status in ('created', 'payment_pending', 'paid', 'cancelled', 'refunded', 'failed')),
  total_minor bigint not null check (total_minor >= 0),
  currency char(3) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (owner_id is not null or guest_handle_hash is not null)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  product_name_snapshot text not null,
  variant_snapshot jsonb not null,
  quantity integer not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor > 0),
  created_at timestamptz not null default now()
);

create index addresses_owner_idx on public.addresses (owner_id);
create index carts_owner_idx on public.carts (owner_id);
create index cart_items_cart_idx on public.cart_items (cart_id);
create index orders_owner_idx on public.orders (owner_id, created_at desc);
create index order_items_order_idx on public.order_items (order_id);

alter table public.profiles enable row level security;
alter table public.addresses enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "profiles_select_own" on public.profiles for select to authenticated using ((select auth.uid()) = owner_id);
create policy "profiles_insert_own" on public.profiles for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "profiles_update_own" on public.profiles for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);

create policy "addresses_select_own" on public.addresses for select to authenticated using ((select auth.uid()) = owner_id);
create policy "addresses_insert_own" on public.addresses for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "addresses_update_own" on public.addresses for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "addresses_delete_own" on public.addresses for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "carts_select_own" on public.carts for select to authenticated using ((select auth.uid()) = owner_id);
create policy "carts_insert_own" on public.carts for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "carts_update_own" on public.carts for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy "carts_delete_own" on public.carts for delete to authenticated using ((select auth.uid()) = owner_id);

create policy "cart_items_select_own" on public.cart_items for select to authenticated using (
  exists (select 1 from public.carts where carts.id = cart_id and carts.owner_id = (select auth.uid()))
);
create policy "cart_items_insert_own" on public.cart_items for insert to authenticated with check (
  exists (select 1 from public.carts where carts.id = cart_id and carts.owner_id = (select auth.uid()))
);
create policy "cart_items_update_own" on public.cart_items for update to authenticated using (
  exists (select 1 from public.carts where carts.id = cart_id and carts.owner_id = (select auth.uid()))
) with check (
  exists (select 1 from public.carts where carts.id = cart_id and carts.owner_id = (select auth.uid()))
);
create policy "cart_items_delete_own" on public.cart_items for delete to authenticated using (
  exists (select 1 from public.carts where carts.id = cart_id and carts.owner_id = (select auth.uid()))
);

create policy "orders_select_own" on public.orders for select to authenticated using ((select auth.uid()) = owner_id);
create policy "order_items_select_own" on public.order_items for select to authenticated using (
  exists (select 1 from public.orders where orders.id = order_id and orders.owner_id = (select auth.uid()))
);

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.addresses to authenticated;
grant select, insert, update, delete on public.carts to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;
