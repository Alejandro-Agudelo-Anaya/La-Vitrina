-- Server-only consent and encrypted instrument. Legacy plans never opt in implicitly.
create table public.membership_billing (
  owner_id text primary key references public.memberships(owner_id) on delete cascade,
  sealed_token text,
  consent_at timestamptz,
  authorized_amount bigint not null check (authorized_amount > 0),
  currency char(3) not null,
  pending_payment_id uuid unique references public.payments(id),
  updated_at timestamptz not null default now()
);
alter table public.membership_billing enable row level security;
revoke all on public.membership_billing from anon, authenticated;
create index membership_due_idx on public.memberships (renews_at) where status = 'active';
-- Keep invoice boundaries precise, including payments near midnight in Colombia.
alter table public.membership_invoices
  alter column period_start type timestamptz using period_start::timestamp at time zone 'America/Bogota',
  alter column period_end type timestamptz using period_end::timestamp at time zone 'America/Bogota';
insert into public.products (category_id, slug, name_es, name_en, description_es, description_en,
 price_minor, member_price_minor, currency, premium_only, published, featured_order)
select id, 'altura-jersey', 'Altura Jersey', 'Altura Jersey',
 'Camiseta de ciclismo con paneles de malla, puños de alta visibilidad y estampado topográfico.',
 'Cycling jersey with mesh panels, high-visibility cuffs and a contour print.',
 399900, 359910, 'COP', true, true, 6 from public.categories where slug = 'cycling'
on conflict (slug) do nothing;

insert into public.product_variants (product_id, sku, size_label, color_label, stock_available)
select products.id, item.sku, item.size_label, 'graphite', item.stock
from public.products cross join (values ('alt-s', 'S', 4), ('alt-m', 'M', 6), ('alt-l', 'L', 5)) item(sku,size_label,stock)
where products.slug = 'altura-jersey' on conflict (sku) do nothing;

insert into public.product_media (product_id, source_path, alt_text)
select id, '/products/altura.webp', 'Altura Jersey · Vitrina+' from public.products p
where slug = 'altura-jersey' and not exists (select 1 from public.product_media where product_id = p.id);
