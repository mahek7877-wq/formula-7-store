# Formula 7: Store + Admin Panel (v2)

React 18 + TypeScript + Vite + Tailwind + shadcn/ui + Supabase. Lovable-compatible layout.

- **Store** (`/`): gold theme, big banner + scrolling strip, 2 awareness videos + description, Buy Now drawer, Razorpay checkout, order receipt, order tracker, support/callback form, certificate badges (tap → PDF), **11 languages with country flags**.
- **Admin** (`/admin`): Orders & CRM, Products & Photos, **Homepage** (banner, videos, description), Brand & Certificates (colours, badges, certificate PDFs), Support Inbox, Store & Razorpay settings.

### Languages
English 🇬🇧, हिन्दी 🇮🇳, मराठी 🇮🇳, ગુજરાતી 🇮🇳, தமிழ் 🇮🇳, বাংলা 🇧🇩, नेपाली 🇳🇵, العربية 🇦🇪 (right-to-left), 简体中文 🇨🇳, 日本語 🇯🇵, Русский 🇷🇺.
- The language picker is in the header and footer. The choice is remembered, and the first visit follows the phone's language.
- **What gets translated:** all store buttons, labels, checkout, tracking, support and the default badge names.
- **What stays as you typed it in Admin:** product names/descriptions, hero text, the description section and policies.
- Translations live in `src/i18n/locales/*.ts`. Please have a native speaker review them before launch.

---

## 1. Run it locally (no Supabase needed)

```bash
npm install
npm run dev
```
- Store: http://localhost:8080
- Admin: http://localhost:8080/admin. Without Supabase it asks for a **local demo login**:
  - ID: `admin@formula7.store`
  - Password: `formula7admin`

  You can change these with `VITE_DEMO_ADMIN_EMAIL` / `VITE_DEMO_ADMIN_PASSWORD` in `.env`. The demo shows sample orders, and changes are not saved.

Without Supabase, the store runs from the defaults in `src/data/defaults.ts`. Orders are not saved.

---

## 2. Connect Supabase (orders, admin login, photo uploads)

1. Create a project at supabase.com, or connect Supabase / Lovable Cloud inside Lovable.
2. **Supabase → SQL Editor:** run these two files **in order**:
   1. `supabase/migrations/20261213000000_formula7_schema.sql`
   2. `supabase/migrations/20261213020000_gold_certificates.sql` (gold theme, certificate PDFs, banner/videos/description, `certificates` + `media` storage)

   Already ran the first file earlier? Just run the second one.
   It creates the tables, security rules (RLS), order functions and the `product-images` storage bucket, and seeds the 8 products, settings and 5 certifications. It's safe to run again.
3. Create `.env` in the project root (Lovable fills these in automatically when Supabase is connected):
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=your-anon-or-publishable-key
   ```
4. **Create your admin ID & password:** open `/admin`. The first time, it shows **"Create admin account"**.
   Enter your email and password (8+ characters). If Supabase asks you to confirm your email, click the link in your inbox, then log in.
   **The first account becomes the admin automatically.** After that, the form disappears and nobody else can become admin.
   - Do this right after connecting Supabase.
   - Then turn **off** new sign-ups: Supabase → Authentication → Sign In / Providers → "Allow new users to sign up".
   - In Supabase → Authentication → URL Configuration, set **Site URL** to your store URL so confirmation/reset links open the right site.
   - **Forgot password?** is on the login screen. **Change password** is in the admin header.
   - To add a second admin later, create their account, then run in SQL Editor:
     `insert into public.admin_users (user_id) select id from auth.users where email = 'staff@formula7.store';`
5. Open `/admin` and log in.

## 3. Razorpay

**Quick (client mode):** in Admin → *Store & Razorpay*, paste your **Key ID** (`rzp_test_…` for testing, `rzp_live_…` for real payments).
Orders are saved with payment status **"Paid · verify"**. Check the payment in the Razorpay Dashboard, then set it to **Paid ✓** in the order screen. Also turn on auto-capture in the Razorpay Dashboard.

**Recommended for live (server mode):** payments are verified automatically.
1. Supabase → Edge Functions → **Secrets**: add `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`.
2. Deploy both functions in `supabase/functions/` (`create-razorpay-order`, `verify-razorpay-payment`). Lovable deploys them when Supabase is connected; with the CLI, run `supabase functions deploy <name>`.
   Shoppers aren't logged in, so in `supabase/config.toml` set:
   ```toml
   [functions.create-razorpay-order]
   verify_jwt = false
   [functions.verify-razorpay-payment]
   verify_jwt = false
   ```
3. In `.env`, set `VITE_RAZORPAY_USE_SERVER=true`.

**Never put the Key Secret in `.env`, the admin panel, or any frontend file.**

---

## Certificates (tap a badge → PDF)
Admin → **Brand & Certificates** → *Certifications & trust badges*. For each badge:
- **Upload PDF** (max 10 MB; JPG/PNG scans also work). Customers tap the badge to see it.
- **Show in section** puts the badge under *100% Satisfaction Guarantee* or *Certified Product*.
- You can change the badge image, hide a badge, reorder badges, or add new ones.

Badge images are in `public/badges/`.

## Big banner, videos, description
Admin → **Homepage**:
- **Banner:** desktop image (1920×820) and optional mobile image (1080×1350), plus where it links to.
- **Scrolling gold strip:** one message per line.
- **Videos:** paste a YouTube link (normal / Shorts / youtu.be) or upload an MP4 (max 50 MB, the Supabase free-plan limit). Add up to 4; 2 look best.
- **Description:** blocks with an emoji, heading, intro, bullet points and a closing line.

## How it works

| Feature | Where |
|---|---|
| Product prices & shipping charged | Calculated **in the database** (`create_pending_order`), never trusted from the browser |
| Order tracking | `track_order()` needs **Order ID + mobile number**, so nobody can look up someone else's order by phone alone |
| Who can read orders/tickets | Only users in `admin_users` (Row Level Security) |
| Photos | Supabase Storage bucket `product-images` (public read, admin-only upload) |
| Theme colours | `store_settings` → applied as CSS variables at runtime (`src/lib/color.ts`) |
| WhatsApp templates | `src/utils/whatsapp.ts` |
| Shipping label / invoice | Admin → open an order → *Label & Invoice* → Print. The outer label uses the neutral sender name and contents text from Settings |

## Deploy on Lovable
Push this folder to GitHub and import it in Lovable (or paste the files into a Lovable project), then connect Supabase and follow sections 2–3. Publish from Lovable when ready.
