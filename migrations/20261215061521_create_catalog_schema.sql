-- create catalog schema

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_es text not null,
  name_en text not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name_es text not null,
  name_en text not null,
  description_es text not null,
  description_en text not null,
  price_minor bigint not null check (price_minor > 0),
  member_price_minor bigint check (member_price_minor > 0 and member_price_minor < price_minor),
  currency char(3) not null default 'COP',
  premium_only boolean not null default false,
  published boolean not null default false,
  featured_order integer,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  size_label text not null,
  color_label text not null,
  stock_available integer not null default 0 check (stock_available >= 0),
  stock_reserved integer not null default 0 check (stock_reserved >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, size_label, color_label)
);

create table public.product_media (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  source_path text not null,
  alt_text text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index categories_slug_idx on public.categories (slug);
create index products_category_idx on public.products (category_id);
create index products_published_featured_idx on public.products (published, featured_order);
create index product_variants_product_idx on public.product_variants (product_id);
create index product_media_product_idx on public.product_media (product_id, sort_order);

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_media enable row level security;

create policy "categories_public_read" on public.categories for select
  to anon, authenticated using (active = true);
create policy "products_public_read" on public.products for select
  to anon, authenticated using (published = true);
create policy "product_variants_public_read" on public.product_variants for select
  to anon, authenticated using (
    exists (select 1 from public.products where products.id = product_id and products.published = true)
  );
create policy "product_media_public_read" on public.product_media for select
  to anon, authenticated using (
    exists (select 1 from public.products where products.id = product_id and products.published = true)
  );

grant select on public.categories to anon, authenticated;
grant select on public.products to anon, authenticated;
grant select on public.product_variants to anon, authenticated;
grant select on public.product_media to anon, authenticated;
