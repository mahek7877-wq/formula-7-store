-- ═══════════════════════════════════════════════════════════════════
--  FORMULA 7 — Upgrade 2: gold theme, certificate PDFs, big banner, videos, description
--  Run AFTER 20261213000000_formula7_schema.sql. Safe to re-run.
-- ═══════════════════════════════════════════════════════════════════

-- 1) Certificates: PDF link + which section the badge appears in
alter table public.certifications add column if not exists pdf_url text not null default '';
alter table public.certifications add column if not exists section text not null default 'certified';
do $$ begin
  alter table public.certifications add constraint certifications_section_chk check (section in ('guarantee', 'certified'));
exception when duplicate_object then null; end $$;

-- 2) Storage bucket for certificate PDFs (and scanned images)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('certificates', 'certificates', true, 10485760, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "public read certificates" on storage.objects;
create policy "public read certificates" on storage.objects for select using (bucket_id = 'certificates');
drop policy if exists "admins upload certificates" on storage.objects;
create policy "admins upload certificates" on storage.objects for insert with check (bucket_id = 'certificates' and public.is_admin());
drop policy if exists "admins update certificates" on storage.objects;
create policy "admins update certificates" on storage.objects for update using (bucket_id = 'certificates' and public.is_admin());
drop policy if exists "admins delete certificates" on storage.objects;
create policy "admins delete certificates" on storage.objects for delete using (bucket_id = 'certificates' and public.is_admin());

-- 3) Gold theme — only if the colours are still the old green defaults (keeps any custom colours you chose)
update public.store_settings set
  primary_color = '#8F6B0E', accent_color = '#D4AF37', background_color = '#FFFCF5', text_color = '#1F1A12'
where id = 1 and upper(primary_color) = '#14532D';
update public.store_settings set announcement_bg = '#1C1408', announcement_fg = '#F3D27A'
where id = 1 and upper(announcement_bg) = '#14532D';

alter table public.store_settings alter column primary_color set default '#8F6B0E';
alter table public.store_settings alter column accent_color set default '#D4AF37';
alter table public.store_settings alter column background_color set default '#FFFCF5';
alter table public.store_settings alter column text_color set default '#1F1A12';
alter table public.store_settings alter column announcement_bg set default '#1C1408';
alter table public.store_settings alter column announcement_fg set default '#F3D27A';

-- 4) Badge images (files live in /public/badges of the website).
--    The first time this runs, the 5 old icon-only badges are hidden (you can re-enable them in Admin).
do $$
begin
  if not exists (select 1 from public.certifications where image_url like '/badges/%') then
    update public.certifications set is_active = false
     where image_url = '' and title in (
       'GMP Certified Manufacturing', 'Lab Tested Herbal Ingredients', 'Expert Ayurvedic Doctors'' Supervision',
       'Hygienic & 100% Discreet Packaging', 'Razorpay Verified Safe Checkout');

    insert into public.certifications (title, description, icon, image_url, section, sort_order) values
      ('100% Customer Satisfaction', 'Satisfaction guaranteed on every order', 'Award', '/badges/customer-satisfaction.png', 'guarantee', 1),
      ('100% Natural Ingredients', 'Premium quality herbal ingredients', 'Leaf', '/badges/natural-ingredients.png', 'guarantee', 2),
      ('GMP Certified', 'Good Manufacturing Practice', 'Factory', '/badges/gmp-certified-gold.png', 'guarantee', 3),
      ('AYUSH Licensed', 'Licensed Ayurvedic manufacturing', 'BadgeCheck', '/badges/ayush-licensed.svg', 'certified', 10),
      ('Good Manufacturing Practice', 'GMP compliant production', 'Factory', '/badges/gmp-practice.png', 'certified', 11),
      ('Locally Sourced', 'Herbs sourced in India', 'Leaf', '/badges/locally-sourced.png', 'certified', 12),
      ('100% Authentic Product', 'Genuine Formula 7 products only', 'ShieldCheck', '/badges/authentic-product.png', 'certified', 13),
      ('Make in India', 'Proudly made in India', 'Factory', '/badges/make-in-india.png', 'certified', 14),
      ('Plant Based', 'Plant-based formulations', 'Leaf', '/badges/plant-based.png', 'certified', 15),
      ('Clinically Proven', 'Upload the clinical study PDF in Admin', 'Microscope', '/badges/clinically-proven.png', 'certified', 16),
      ('Halal Certified', 'Upload the Halal certificate PDF in Admin', 'BadgeCheck', '/badges/halal-certified.png', 'certified', 17);
  end if;
end $$;

-- 5) Homepage: big banner, ticker, awareness videos, description blocks
alter table public.store_settings add column if not exists hero_enabled boolean not null default true;
alter table public.store_settings add column if not exists banner_enabled boolean not null default true;
alter table public.store_settings add column if not exists banner_image_url text not null default '';
alter table public.store_settings add column if not exists banner_mobile_image_url text not null default '';
alter table public.store_settings add column if not exists banner_link text not null default '#shop';
alter table public.store_settings add column if not exists ticker_items text[] not null default array[
  'Free shipping on all orders over ₹1,000', '100% discreet packaging', 'Ayurvedic herbal formulations',
  'Secure Razorpay checkout', 'Delivery across India in 7–10 days'];
alter table public.store_settings add column if not exists videos_title text not null default '';
alter table public.store_settings add column if not exists videos jsonb not null default '[]'::jsonb;   -- [{title,url,kind:'youtube'|'file',poster}]
alter table public.store_settings add column if not exists about_blocks jsonb not null default '[]'::jsonb; -- [{emoji,title,intro,points[],outro}]

update public.store_settings set about_blocks = $json$[
 {"emoji":"🌿","title":"Formula 7 Kyun Alag Hai?","intro":"Formula 7 sirf temporary excitement nahi deta, balki body ke root cause par kaam karta hai:",
  "points":["Blood circulation improve karta hai","Natural testosterone support deta hai","Nervous system ko strengthen karta hai","Stress & anxiety kam karta hai","Deep energy activate karta hai"],
  "outro":"Isse natural hardness, better timing aur long-lasting performance milti hai."},
 {"emoji":"💪","title":"Powerful Benefits of Formula 7","intro":"",
  "points":["Stamina & timing me zabardast improvement","Sexual weakness par natural control","Hardness, performance & confidence boost","Energy & power me strong increase","Stress kam, focus aur excitement zyada","Overall vitality & masculinity enhancement"],
  "outro":""},
 {"emoji":"💪","title":"Kaise Kaam Karta Hai Formula 7?","intro":"Formula 7 ka advanced ayurvedic herbal blend:",
  "points":["Body me blood flow better karta hai","Hormonal balance support karta hai","Energy cells activate karta hai","Nervous system ko strong banata hai"],
  "outro":"Isse performance natural tareeke se powerful & long-lasting ho jaati hai — bina kisi harmful side effects ke."}
]$json$::jsonb
where id = 1 and about_blocks = '[]'::jsonb;

-- 6) Storage bucket for banner images & videos (up to 50 MB — the Supabase free-plan file limit)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['video/mp4','video/webm','video/quicktime','image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "public read media" on storage.objects;
create policy "public read media" on storage.objects for select using (bucket_id = 'media');
drop policy if exists "admins upload media" on storage.objects;
create policy "admins upload media" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins update media" on storage.objects;
create policy "admins update media" on storage.objects for update using (bucket_id = 'media' and public.is_admin());
drop policy if exists "admins delete media" on storage.objects;
create policy "admins delete media" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());
