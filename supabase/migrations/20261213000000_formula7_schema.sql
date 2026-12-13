-- ═══════════════════════════════════════════════════════════════════
--  FORMULA 7 — Supabase schema, security (RLS), functions, storage, seed
--  Run once in Supabase → SQL Editor (or via `supabase db push`).
--  Safe to re-run: uses IF NOT EXISTS / ON CONFLICT where possible.
-- ═══════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ───────────────────────── Admins ─────────────────────────
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

drop policy if exists "admins read admin list" on public.admin_users;
create policy "admins read admin list" on public.admin_users for select using (public.is_admin());

-- updated_at helper
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end; $$;

-- ───────────────────────── Products ─────────────────────────
create table if not exists public.products (
  id                text primary key,                -- URL-safe slug
  name              text not null,
  price             integer not null check (price >= 0),        -- ₹ selling price
  mrp               integer check (mrp is null or mrp >= 0),    -- ₹ MRP (shown struck-through if > price)
  badge             text not null default '',
  hindi_tagline     text not null default '',
  category          text not null,
  short_description text not null default '',
  description       text not null default '',
  ingredients       text[] not null default '{}',
  how_to_use        text not null default '',
  net_quantity      text not null default '',
  images            text[] not null default '{}',
  is_active         boolean not null default true,
  in_stock          boolean not null default true,
  featured          boolean not null default false,
  sort_order        integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
drop trigger if exists products_touch on public.products;
create trigger products_touch before update on public.products for each row execute function public.touch_updated_at();
alter table public.products enable row level security;

drop policy if exists "public reads active products" on public.products;
create policy "public reads active products" on public.products for select using (is_active or public.is_admin());
drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Store settings (single row) ─────────────────────────
create table if not exists public.store_settings (
  id                      integer primary key default 1 check (id = 1),
  store_name              text not null default 'Formula 7',
  -- Payments & shipping
  razorpay_key_id         text not null default '',      -- public key only; secret lives in Edge Function secrets
  free_shipping_threshold integer not null default 1000 check (free_shipping_threshold >= 0),
  shipping_fee            integer not null default 60 check (shipping_fee >= 0),
  delivery_estimate       text not null default '7–10 business days',
  -- Contact
  whatsapp_primary        text not null default '917020303825',
  whatsapp_secondary      text not null default '917888087666',
  phone_primary           text not null default '+91 70203 03825',
  phone_secondary         text not null default '+91 7888 087 666',
  support_email           text not null default 'support@formula-7.com',
  store_address           text not null default '',
  gstin                   text not null default '',
  label_sender_name       text not null default 'F7 Dispatch',
  label_contents_text     text not null default 'Personal Care Products',
  -- Brand & theme
  primary_color           text not null default '#14532D',
  accent_color            text not null default '#D97706',
  background_color        text not null default '#F8FAFC',
  text_color              text not null default '#111827',
  logo_url                text not null default '',
  announcement_text       text not null default '',
  announcement_bg         text not null default '#14532D',
  announcement_fg         text not null default '#FFFFFF',
  -- Hero
  hero_badge              text not null default '',
  hero_headline           text not null default '',
  hero_highlight          text not null default '',
  hero_subheadline        text not null default '',
  hero_image_url          text not null default '',
  hero_stats              jsonb not null default '[]'::jsonb,   -- [{ "value": "1 Lakh+", "label": "Happy Customers" }]
  -- Policies (plain text; lines starting with "## " become headings)
  policy_privacy          text not null default '',
  policy_terms            text not null default '',
  policy_refund           text not null default '',
  footer_disclaimer       text not null default '',
  updated_at              timestamptz not null default now()
);
drop trigger if exists settings_touch on public.store_settings;
create trigger settings_touch before update on public.store_settings for each row execute function public.touch_updated_at();
alter table public.store_settings enable row level security;

drop policy if exists "public reads settings" on public.store_settings;
create policy "public reads settings" on public.store_settings for select using (true);
drop policy if exists "admins update settings" on public.store_settings;
create policy "admins update settings" on public.store_settings for update using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Certifications ─────────────────────────
create table if not exists public.certifications (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text not null default '',
  icon        text not null default 'ShieldCheck',  -- Lucide icon name (used when image_url is empty)
  image_url   text not null default '',
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);
alter table public.certifications enable row level security;

drop policy if exists "public reads active certifications" on public.certifications;
create policy "public reads active certifications" on public.certifications for select using (is_active or public.is_admin());
drop policy if exists "admins manage certifications" on public.certifications;
create policy "admins manage certifications" on public.certifications for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Orders ─────────────────────────
create table if not exists public.orders (
  id                   uuid primary key default gen_random_uuid(),
  order_number         text not null unique,
  customer_name        text not null,
  phone                text not null,
  email                text not null,
  address              text not null,
  city                 text not null,
  state                text not null,
  pincode              text not null,
  items                jsonb not null,           -- [{ product_id, name, price, qty }]
  subtotal             integer not null,
  shipping             integer not null,
  total                integer not null,
  -- pending   = checkout opened, not paid yet (abandoned if it stays here)
  -- unverified= paid in client mode (check in Razorpay Dashboard)
  -- paid      = signature verified by Edge Function
  payment_status       text not null default 'pending' check (payment_status in ('pending','unverified','paid','failed','refunded')),
  status               text not null default 'new' check (status in ('new','packed','shipped','delivered','cancelled')),
  razorpay_order_id    text,
  razorpay_payment_id  text,
  razorpay_signature   text,
  courier_name         text not null default '',
  tracking_number      text not null default '',
  tracking_url         text not null default '',
  admin_notes          text not null default '',
  paid_at              timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index if not exists orders_phone_idx on public.orders (phone);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_rzp_order_idx on public.orders (razorpay_order_id);
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated_at();
alter table public.orders enable row level security;

-- No public policies: shoppers create/track orders only through the functions below.
drop policy if exists "admins manage orders" on public.orders;
create policy "admins manage orders" on public.orders for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Support tickets ─────────────────────────
create table if not exists public.support_tickets (
  id             uuid primary key default gen_random_uuid(),
  name           text not null check (char_length(name) between 2 and 100),
  phone          text not null check (phone ~ '^[6-9][0-9]{9}$'),
  topic          text not null default 'Product Guidance' check (char_length(topic) <= 60),
  message        text not null default '' check (char_length(message) <= 1000),
  preferred_time text not null default '' check (char_length(preferred_time) <= 60),
  order_number   text not null default '' check (char_length(order_number) <= 30),
  status         text not null default 'open' check (status in ('open','resolved')),
  internal_notes text not null default '',
  created_at     timestamptz not null default now(),
  resolved_at    timestamptz
);
alter table public.support_tickets enable row level security;

drop policy if exists "anyone can submit a ticket" on public.support_tickets;
create policy "anyone can submit a ticket" on public.support_tickets for insert
  with check (status = 'open' and internal_notes = '' and resolved_at is null);
drop policy if exists "admins manage tickets" on public.support_tickets;
create policy "admins manage tickets" on public.support_tickets for all using (public.is_admin()) with check (public.is_admin());

-- ───────────────────────── Order functions ─────────────────────────

-- Creates a PENDING order with prices & shipping computed from the database.
-- Returns the trusted total. Used by the storefront (client mode) and by the
-- create-razorpay-order Edge Function (server mode).
create or replace function public.create_pending_order(p_items jsonb, p_customer jsonb)
returns table (order_id uuid, order_number text, subtotal integer, shipping integer, total integer)
language plpgsql security definer set search_path = public as $$
declare
  v_item      jsonb;
  v_product   public.products%rowtype;
  v_qty       integer;
  v_lines     jsonb := '[]'::jsonb;
  v_subtotal  integer := 0;
  v_shipping  integer;
  v_settings  public.store_settings%rowtype;
  v_number    text;
  v_id        uuid;
  v_phone     text := coalesce(p_customer->>'phone', '');
  v_pincode   text := coalesce(p_customer->>'pincode', '');
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    raise exception 'Cart is empty or too large';
  end if;
  if v_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Invalid mobile number'; end if;
  if v_pincode !~ '^[1-9][0-9]{5}$' then raise exception 'Invalid pincode'; end if;
  if char_length(coalesce(p_customer->>'name','')) < 2 then raise exception 'Name required'; end if;
  if coalesce(p_customer->>'email','') !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' then raise exception 'Invalid email'; end if;
  if char_length(coalesce(p_customer->>'address','')) < 5 then raise exception 'Address required'; end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    select * into v_product from public.products where id = v_item->>'id' and is_active;
    if not found then raise exception 'Product not available: %', v_item->>'id'; end if;
    if not v_product.in_stock then raise exception '% is out of stock', v_product.name; end if;
    v_qty := (v_item->>'qty')::integer;
    if v_qty is null or v_qty < 1 or v_qty > 10 then raise exception 'Invalid quantity'; end if;
    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_lines := v_lines || jsonb_build_object('product_id', v_product.id, 'name', v_product.name, 'price', v_product.price, 'qty', v_qty);
  end loop;

  select * into v_settings from public.store_settings where id = 1;
  v_shipping := case when v_subtotal >= coalesce(v_settings.free_shipping_threshold, 1000) then 0 else coalesce(v_settings.shipping_fee, 60) end;

  loop
    v_number := 'F7-' || to_char(now() at time zone 'Asia/Kolkata', 'YYMMDD') || '-' || lpad((floor(random() * 100000))::int::text, 5, '0');
    exit when not exists (select 1 from public.orders o where o.order_number = v_number);
  end loop;

  insert into public.orders (order_number, customer_name, phone, email, address, city, state, pincode, items, subtotal, shipping, total)
  values (
    v_number,
    left(trim(p_customer->>'name'), 100), v_phone, left(lower(trim(p_customer->>'email')), 120),
    left(trim(p_customer->>'address'), 400), left(trim(coalesce(p_customer->>'city','')), 60),
    left(trim(coalesce(p_customer->>'state','')), 60), v_pincode,
    v_lines, v_subtotal, v_shipping, v_subtotal + v_shipping
  )
  returning id into v_id;

  return query select v_id, v_number, v_subtotal, v_shipping, v_subtotal + v_shipping;
end; $$;

-- Client mode only: records the Razorpay payment ID against a pending order.
-- Marked "unverified" — the admin confirms it in the Razorpay Dashboard.
create or replace function public.confirm_client_payment(p_order_number text, p_payment_id text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_payment_id !~ '^pay_[A-Za-z0-9]{6,40}$' then return false; end if;
  update public.orders
     set payment_status = 'unverified', razorpay_payment_id = p_payment_id, paid_at = now()
   where order_number = p_order_number and payment_status = 'pending' and razorpay_order_id is null;
  return found;
end; $$;

-- Customer self-service tracking. Requires BOTH order number and mobile number,
-- so nobody can look up someone else's orders by phone alone (privacy).
create or replace function public.track_order(p_order_number text, p_phone text)
returns table (order_number text, status text, payment_status text, courier_name text, tracking_number text,
               tracking_url text, item_count integer, total integer, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select o.order_number, o.status, o.payment_status, o.courier_name, o.tracking_number, o.tracking_url,
         (select coalesce(sum((i->>'qty')::int), 0) from jsonb_array_elements(o.items) i)::int,
         o.total, o.created_at, o.updated_at
    from public.orders o
   where o.order_number = upper(trim(p_order_number))
     and o.phone = regexp_replace(p_phone, '\D', '', 'g')
     and o.payment_status in ('paid', 'unverified')
   limit 1;
$$;

revoke all on function public.create_pending_order(jsonb, jsonb) from public;
revoke all on function public.confirm_client_payment(text, text) from public;
revoke all on function public.track_order(text, text) from public;
grant execute on function public.create_pending_order(jsonb, jsonb) to anon, authenticated, service_role;
grant execute on function public.confirm_client_payment(text, text) to anon, authenticated, service_role;
grant execute on function public.track_order(text, text) to anon, authenticated, service_role;
grant execute on function public.is_admin() to anon, authenticated;

-- ───────────────────────── First-admin setup (no SQL needed) ─────────────────────────
-- /admin shows "Create admin account" only while no admin exists.
-- The FIRST account that signs in while admin_users is empty becomes the admin; after that it's locked.
create or replace function public.admin_exists()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users);
$$;

create or replace function public.claim_first_admin()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then return false; end if;
  lock table public.admin_users in exclusive mode;           -- no race between two sign-ups
  if exists (select 1 from public.admin_users) then
    return exists (select 1 from public.admin_users where user_id = auth.uid());
  end if;
  insert into public.admin_users (user_id) values (auth.uid());
  return true;
end; $$;

revoke all on function public.admin_exists() from public;
revoke all on function public.claim_first_admin() from public;
grant execute on function public.admin_exists() to anon, authenticated;
grant execute on function public.claim_first_admin() to authenticated;

-- ───────────────────────── Table privileges (RLS above decides which rows) ─────────────────────────
grant select on public.products, public.store_settings, public.certifications to anon, authenticated;
grant insert on public.support_tickets to anon, authenticated;
grant all on public.products, public.store_settings, public.certifications, public.orders, public.support_tickets, public.admin_users to authenticated, service_role;

-- ───────────────────────── Storage: product-images bucket ─────────────────────────
-- Folders used: products/<product-id>/…, brand/…, certifications/…
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif','image/svg+xml'])
on conflict (id) do nothing;

drop policy if exists "public read product-images" on storage.objects;
create policy "public read product-images" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "admins upload product-images" on storage.objects;
create policy "admins upload product-images" on storage.objects for insert with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins update product-images" on storage.objects;
create policy "admins update product-images" on storage.objects for update using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admins delete product-images" on storage.objects;
create policy "admins delete product-images" on storage.objects for delete using (bucket_id = 'product-images' and public.is_admin());

-- ═══════════════════════════════ SEED DATA ═══════════════════════════════

insert into public.store_settings (
  id, store_address, announcement_text, hero_badge, hero_headline, hero_highlight, hero_subheadline, hero_stats,
  policy_privacy, policy_terms, policy_refund, footer_disclaimer
) values (
  1,
  'Shop No. 122, Mayur Trade Center, Chinchwad Station Rd, Chinchwad, Pimpri-Chinchwad, Pune, Maharashtra 411019',
  '🚚 Free Discreet Delivery on Orders Above ₹1,000 | 100% Privacy Guaranteed',
  'India''s Leading Men''s & Herbal Wellness Brand — Trusted by Over 1 Lakh Men',
  'Nature''s Power.',
  'Your Strength.',
  'Time-tested Ayurvedic herbs like Ashwagandha, Shilajit & Safed Musli — delivered in 100% discreet packaging. No signup. Pay in one step with UPI, cards or net banking.',
  '[{"value":"1 Lakh+","label":"Happy Customers"},{"value":"100%","label":"Discreet Packaging"},{"value":"7–10 Days","label":"Pan-India Delivery"}]'::jsonb,
  E'## What we collect\nWhen you order, we collect your name, mobile/WhatsApp number, email and delivery address — only what is needed to deliver your order and contact you about it.\nPayments are processed by Razorpay. We never see or store your card, UPI PIN or net-banking credentials.\n## How we use it\nTo process, ship and support your order, and to send updates by SMS, WhatsApp or email. We never sell or rent your personal information.\n## Discreet & confidential\nAll orders ship in plain, unbranded packaging with no product names on the outside.\n## Contact\nFor any privacy request, write to support@formula-7.com.',
  E'## 18+ only\nThis is an adult wellness store. By placing an order you confirm that you are 18 years of age or older.\n## Products & information\nOur products are Ayurvedic / herbal wellness products and personal wellness devices. Information on this site is for general wellness purposes and is not medical advice. Results vary from person to person.\n## Pricing & payment\nAll prices are in Indian Rupees (₹). Payments are securely processed by Razorpay.\n## Governing law\nThese terms are governed by the laws of India, with jurisdiction in Pune, Maharashtra.',
  E'## Shipping\nFree shipping on orders of ₹1,000 and above; a flat ₹60 fee applies below that. Estimated delivery: 7–10 business days across India, in 100% discreet packaging.\n## Returns & refunds\nFor hygiene and safety reasons, opened or used personal wellness items are non-returnable and non-refundable.\nIf your order arrives damaged, incorrect or incomplete, contact us within 48 hours of delivery with your Order ID and an unboxing photo/video.\n## Cancellations\nOrders can be cancelled before dispatch via WhatsApp or email. Approved refunds go back to the original payment method.',
  'Our products are Ayurvedic / herbal wellness products and are not intended to diagnose, treat, cure or prevent any disease. Results may vary. Consult a qualified healthcare practitioner before use, especially if you have a medical condition, take medication, or have known allergies. Keep out of reach of children. For adults 18+ only.'
) on conflict (id) do nothing;

insert into public.certifications (title, description, icon, sort_order)
select * from (values
  ('GMP Certified Manufacturing', 'Strict quality-controlled production standards', 'Factory', 1),
  ('Lab Tested Herbal Ingredients', 'Verified purity and potency', 'FlaskConical', 2),
  ('Expert Ayurvedic Doctors'' Supervision', 'Formulated by experienced Ayurvedic specialists', 'Stethoscope', 3),
  ('Hygienic & 100% Discreet Packaging', 'Plain, confidential outer box with zero product details visible', 'PackageCheck', 4),
  ('Razorpay Verified Safe Checkout', '256-bit encrypted UPI, Card & NetBanking payments', 'ShieldCheck', 5)
) as seed(title, description, icon, sort_order)
where not exists (select 1 from public.certifications);

insert into public.products (id, name, price, badge, hindi_tagline, category, short_description, description, ingredients, how_to_use, net_quantity, featured, sort_order) values
  ('stamina-prash-125gm', 'Stamina Prash 125GM', 1499, '⚡ Fast Selling', 'दमदार स्टैमिना, जबरदस्त परफॉर्मेंस', 'Stamina & Vitality',
   'Traditional Ayurvedic prash crafted with 22 potent herbs.',
   'Crafted with 22 potent Ayurvedic & Unani herbs for daily stamina and strength.',
   array['Ashwagandha','Kaunch Beej','Siyah Musli','Salab Panja','Gokhru','Aqarqarah','Safed & Surkh Behman','Kushta Abrak','Kushta Chandi','Kushta Faulad'],
   'Take 1–2 teaspoons twice daily with warm milk or lukewarm water after meals (recommended 6–8 weeks regular use).', '125 g', true, 1),
  ('shilajit-resin', 'Shilajit Resin Formula 7', 999, '🔥 High Demand', 'शुद्ध शक्ति, सीधे हिमालय से', 'Stamina & Vitality',
   'Premium lab-tested Himalayan Shilajit resin.',
   'Premium lab-tested Himalayan Shilajit resin to boost daily energy, physical stamina, endurance, and male vitality.',
   array['Purified Himalayan Shilajit resin'], '', '', true, 2),
  ('oil-formula-7-25ml', 'Oil Formula 7 25ml', 1557, '⭐ Top Rated', 'और ज्यादा सख्त, मोटा और लंबा बनाएं', 'Herbal Oils',
   'Fast-absorbing 25ml herbal wellness massage oil.',
   'Fast-absorbing 25ml herbal wellness massage oil formulated to support firmness, blood circulation, and dependable confidence.',
   '{}', 'For external use only. Apply a few drops and massage gently. Patch-test before first use.', '25 ml', true, 3),
  ('male-vitality-strength-powder', 'Male Vitality & Strength Powder', 3000, '⚡ Fast Selling', 'झटपट असर, ज्यादा जोश', 'Stamina & Vitality',
   'Herbal powder supplement for daily energy & endurance.',
   'Herbal powder supplement supporting daily energy, active living, and endurance.',
   '{}', 'Mix 5–10 g (1–2 tsp) in warm milk once or twice daily.', '125 g / 150 g', false, 4),
  ('power-plus-capsules', 'Power Plus Capsules', 899, '🔥 Bestseller', 'ज्यादा ताकत, ज्यादा मज़ा', 'Stamina & Vitality',
   'Daily herbal capsules for consistent energy.',
   'Daily herbal capsules crafted to support consistent male energy, strength, and vitality.',
   '{}', '', '', true, 5),
  ('men-powerup-automatic-pump', 'Men Powerup Automatic Pump', 5500, '🔥 Bestseller', 'दमदार सख्त और लंबा', 'Wellness Devices',
   'Rechargeable low-noise device with adjustable suction.',
   'Rechargeable low-noise vacuum wellness device with customizable suction intensity levels, USB charging cable, user guide, and discreet packaging.',
   '{}', 'Read the included user guide fully before first use. Start at the lowest intensity setting.', '', false, 6),
  ('men-powerup-manual-pump', 'Men Powerup Manual Pump', 1250, '🔥 High Demand', 'ज्यादा मजबूत और मोटा', 'Wellness Devices',
   'Ergonomic manual pump with adjustable suction.',
   'Ergonomic manual vacuum pump crafted with body-safe materials and adjustable suction control.',
   '{}', 'Read the included user guide fully before first use. Use gentle pressure and short sessions.', '', false, 7),
  ('joint-pain-massage-oil', 'Joint Pain Massage Oil', 465, '🔥 Bestseller', 'दर्द से तेज़ राहत, रोज़ाना आराम', 'Joint Care',
   'Fast-absorbing herbal oil for everyday joint comfort.',
   'Fast-absorbing herbal massage oil for everyday joint comfort, stiffness relief, and mobility support.',
   '{}', 'For external use only. Warm a small amount and massage into the affected area 2–3 times daily.', '', true, 8)
on conflict (id) do nothing;

-- ═══════════════════════════════ ADMIN LOGIN ═══════════════════════════════
-- Easiest: open /admin → "Create admin account". The first account becomes admin automatically.
-- Manual alternative (e.g. to add a 2nd admin later):
--    insert into public.admin_users (user_id) select id from auth.users where email = 'staff@formula-7.com';
