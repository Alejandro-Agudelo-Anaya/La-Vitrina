-- Public reference data for preview and production. Safe to re-run.

insert into public.membership_plans (
  code, name_es, name_en, description_es, description_en, price_minor,
  currency, interval_months, active
) values (
  'vitrina_plus', 'Vitrina+', 'Vitrina+',
  'Acceso anticipado, precio de miembro y productos exclusivos.',
  'Early access, member pricing, and exclusive products.',
  49900, 'COP', 1, true
)
on conflict (code) do update set
  name_es = excluded.name_es,
  name_en = excluded.name_en,
  description_es = excluded.description_es,
  description_en = excluded.description_en,
  price_minor = excluded.price_minor,
  currency = excluded.currency,
  interval_months = excluded.interval_months,
  active = excluded.active;

insert into public.categories (slug, name_es, name_en, sort_order, active) values
  ('running', 'Running', 'Running', 0, true),
  ('training', 'Entrenamiento', 'Training', 1, true),
  ('cycling', 'Ciclismo', 'Cycling', 2, true),
  ('football', 'Fútbol', 'Football', 3, true),
  ('outdoor', 'Outdoor', 'Outdoor', 4, true),
  ('recovery', 'Recuperación', 'Recovery', 5, true)
on conflict (slug) do update set
  name_es = excluded.name_es,
  name_en = excluded.name_en,
  sort_order = excluded.sort_order,
  active = excluded.active;

with source (
  slug, category_slug, name_es, name_en, description_es, description_en,
  price_minor, member_price_minor, currency, premium_only, featured_order
) as (
  values
    ('velocity-trail-01', 'running', 'Velocity Trail 01', 'Velocity Trail 01',
      'Zapatilla ligera de respuesta rápida para asfalto, sendero y trayectos híbridos.',
      'Lightweight, fast-response footwear for road, trail, and hybrid routes.',
      699900, 629910, 'COP', false, 0),
    ('apex-training-shell', 'training', 'Apex Training Shell', 'Apex Training Shell',
      'Capa técnica impermeable con ventilación estratégica y volumen sin peso.',
      'Technical waterproof shell with strategic ventilation and weightless volume.',
      489900, 440910, 'COP', false, 1),
    ('peloton-pro-jersey', 'cycling', 'Peloton Pro Jersey', 'Peloton Pro Jersey',
      'Jersey de ciclismo de ajuste profesional con tejido de secado acelerado.',
      'Race-fit cycling jersey with rapid-dry fabric and structured pockets.',
      329900, 296910, 'COP', false, 2),
    ('field-control-boot', 'football', 'Field Control FG', 'Field Control FG',
      'Guayo de precisión para superficies firmes, con control texturizado.',
      'Firm-ground football boot with textured precision control.',
      579900, 521910, 'COP', false, 3),
    ('summit-carbon-poles', 'outdoor', 'Summit Carbon Poles', 'Summit Carbon Poles',
      'Bastones ultraligeros de carbono para ascenso técnico y recorridos largos.',
      'Ultralight carbon poles for technical ascents and long-distance routes.',
      749900, 674910, 'COP', true, 4),
    ('reset-compression-kit', 'recovery', 'Reset Compression Kit', 'Reset Compression Kit',
      'Kit de recuperación con compresión graduada y capa térmica intercambiable.',
      'Recovery kit with graduated compression and interchangeable thermal layers.',
      289900, 260910, 'COP', true, 5)
)
insert into public.products (
  category_id, slug, name_es, name_en, description_es, description_en,
  price_minor, member_price_minor, currency, premium_only, published, featured_order
)
select categories.id, source.slug, source.name_es, source.name_en,
       source.description_es, source.description_en, source.price_minor,
       source.member_price_minor, source.currency, source.premium_only, true,
       source.featured_order
from source
join public.categories on categories.slug = source.category_slug
on conflict (slug) do update set
  category_id = excluded.category_id,
  name_es = excluded.name_es,
  name_en = excluded.name_en,
  description_es = excluded.description_es,
  description_en = excluded.description_en,
  price_minor = excluded.price_minor,
  member_price_minor = excluded.member_price_minor,
  currency = excluded.currency,
  premium_only = excluded.premium_only,
  published = true,
  featured_order = excluded.featured_order,
  updated_at = now();

with source (product_slug, sku, size_label, color_label, stock_available) as (
  values
    ('velocity-trail-01', 'vt01-40-citron', '40', 'citron', 7),
    ('velocity-trail-01', 'vt01-41-citron', '41', 'citron', 11),
    ('velocity-trail-01', 'vt01-42-citron', '42', 'citron', 4),
    ('velocity-trail-01', 'vt01-43-citron', '43', 'citron', 0),
    ('apex-training-shell', 'ats-s-ink', 'S', 'ink', 5),
    ('apex-training-shell', 'ats-m-ink', 'M', 'ink', 9),
    ('apex-training-shell', 'ats-l-ink', 'L', 'ink', 6),
    ('peloton-pro-jersey', 'ppj-s-blue', 'S', 'blue', 3),
    ('peloton-pro-jersey', 'ppj-m-blue', 'M', 'blue', 8),
    ('peloton-pro-jersey', 'ppj-l-blue', 'L', 'blue', 7),
    ('field-control-boot', 'fc-40-coral', '40', 'coral', 5),
    ('field-control-boot', 'fc-41-coral', '41', 'coral', 6),
    ('field-control-boot', 'fc-42-coral', '42', 'coral', 2),
    ('summit-carbon-poles', 'scp-115-ice', '115 cm', 'ice', 4),
    ('summit-carbon-poles', 'scp-125-ice', '125 cm', 'ice', 4),
    ('reset-compression-kit', 'rck-m-black', 'M', 'black', 12),
    ('reset-compression-kit', 'rck-l-black', 'L', 'black', 8)
)
insert into public.product_variants (
  product_id, sku, size_label, color_label, stock_available, stock_reserved
)
select products.id, source.sku, source.size_label, source.color_label,
       source.stock_available, 0
from source
join public.products on products.slug = source.product_slug
on conflict (sku) do update set
  product_id = excluded.product_id,
  size_label = excluded.size_label,
  color_label = excluded.color_label,
  stock_available = excluded.stock_available,
  updated_at = now();

with source (product_slug, source_path, alt_text) as (
  values
    ('velocity-trail-01', '/products/velocity-trail.webp', 'Velocity Trail 01 shoe'),
    ('apex-training-shell', '/products/apex-shell.webp', 'Apex Training Shell jacket'),
    ('peloton-pro-jersey', '/products/peloton-jersey.webp', 'Peloton Pro cycling jersey'),
    ('field-control-boot', '/products/field-control.webp', 'Field Control football boot'),
    ('summit-carbon-poles', '/products/summit-poles.webp', 'Summit carbon poles'),
    ('reset-compression-kit', '/products/reset-kit.webp', 'Reset compression recovery kit')
)
insert into public.product_media (product_id, source_path, alt_text, sort_order)
select products.id, source.source_path, source.alt_text, 0
from source
join public.products on products.slug = source.product_slug
where not exists (
  select 1
  from public.product_media media
  where media.product_id = products.id
    and media.source_path = source.source_path
);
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
