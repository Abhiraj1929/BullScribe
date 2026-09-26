# Bullscribe — Stock Recommendation Subscription Platform

A production-ready **Next.js 16 (App Router, JavaScript)** application for selling
research-backed stock recommendations as subscriptions.

- **Auth & database:** Supabase (PostgreSQL + Supabase Auth + Row Level Security)
- **Payments:** Razorpay (recurring Subscriptions + one-time Orders, webhook-verified)
- **UI:** Tailwind CSS v4 + shadcn/ui components

---

## Feature checklist

| Area | What's included |
| --- | --- |
| Auth | Email/password signup & login, password reset, Google OAuth, email confirmation, session refresh + route protection in `src/proxy.js` |
| Pricing | Monthly ₹1,000 · Annual ₹10,000 · Lifetime ₹29,999 (one-time) with a comparison table |
| Payments | Razorpay Checkout for **subscriptions** and **one-time orders**, HMAC signature verification on both |
| Webhooks | `/api/webhooks/razorpay` verifies `x-razorpay-signature` and syncs every lifecycle event into `subscriptions` |
| Coupons | Admin-created discount codes (`%` or flat ₹) with optional expiry and scope — **first billing cycle only** (auto-refund after charge 1) or **every cycle** — applied at checkout and validated server-side |
| Customer dashboard | Plan/status overview, days remaining, gated recommendations, cancel at period end / cancel now, plan upgrade-downgrade, billing history, account settings |
| Admin dashboard | `requireAdmin()` auth (role = 'admin') + instruction panel with the exact SQL until you are admin; users & subscription view (plans, status, billing history) and CRUD for stock recommendations with publish/unpublish toggle, subscriber count and revenue stats |
| Data model | `profiles`, `subscriptions`, `stock_recommendations` with triggers, helper functions and RLS policies |

---

## 1. Requirements

- Node.js 20.9+ (tested on Node 23)
- A [Supabase](https://supabase.com) project (free tier is fine)
- A [Razorpay](https://dashboard.razorpay.com) account (Test Mode works for local dev)

---

## 2. Installation

```bash
npm install
cp .env.example .env.local   # then fill in real values
```

---

## 3. Supabase setup

### 3.1 Create the schema

1. Supabase Dashboard → **SQL Editor → New query**
2. Paste and run `supabase/migrations/0001_init.sql`
3. Paste and run `supabase/migrations/0002_admin_access.sql` (admin policies)
4. Paste and run `supabase/migrations/0003_single_admin.sql` (only one admin may ever exist)
5. Paste and run `supabase/migrations/0004_coupons.sql` (discount codes)
6. Paste and run `supabase/migrations/0005_coupon_first_cycle.sql` (first-cycle coupons + auto-refund bookkeeping)
7. (Optional) Paste and run `supabase/seed.sql` for three sample recommendations

This creates the three tables, the `handle_new_user` trigger (auto-creates a
`profiles` row for every new auth user), `updated_at` triggers, the
`is_admin()` / `has_active_subscription()` helper functions and all RLS policies.

### 3.2 Get your keys

**Project Settings → API**

| Variable | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `anon` public key |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` secret (**server only**) |

### 3.3 Auth configuration

1. **Authentication → Providers**: keep `Email` enabled. For Google OAuth, enable
   the provider and paste the Client ID / Client Secret from the Google Cloud
   console.
2. **Authentication → URL Configuration**
   - Site URL: `http://localhost:3000` (and your production URL later)
   - Redirect URLs: `http://localhost:3000/*` and `https://yourdomain.com/*`
     (this covers `/auth/callback`)
3. Optional for quick local testing: **Authentication → Sign In / Providers →
   Email → turn off "Confirm email"** so signup logs you in immediately.

### 3.4 Make yourself the admin

There is **no separate admin username/password** — you sign in with your normal
account and flip its role in Supabase:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

Verify with `select email, role from public.profiles;`, then open `/admin`.
Until then `/admin` shows an instruction panel with the exact SQL (no silent
redirect). Forgot your password? `/forgot-password` resets the same login.

Rules enforced by `prevent_role_change` (migration `0003_single_admin.sql`):

- the platform allows **exactly one admin** row;
- once an admin exists, app-level role changes are rejected (`Only one admin is
  allowed on this platform`);
- only the SQL editor (`service_role`) can change roles — which is exactly how
  you promote yourself above.

---

## 4. Razorpay setup

### 4.1 API keys

**Dashboard → Settings → API Keys → Generate Key** → `RAZORPAY_KEY_ID` +
`RAZORPAY_KEY_SECRET`.

### 4.2 Plans

Create two recurring plans (Dashboard → Subscriptions → Plans → Create plan):

| Plan | Period | Amount |
| --- | --- | --- |
| Bullscribe Monthly | 1 month | ₹1,000 (`100000` paise) |
| Bullscribe Annual | 1 year | ₹10,000 (`1000000` paise) |

Put the resulting ids into `RAZORPAY_PLAN_ID_MONTHLY` and
`RAZORPAY_PLAN_ID_ANNUAL`. Shortcut via API:

```bash
curl -u rzp_test_KEY:SECRET https://api.razorpay.com/v1/plans \
  -d period=monthly -d interval=1 \
  -d 'item[name]=Bullscribe Monthly' \
  -d item[amount]=100000 -d item[currency]=INR

curl -u rzp_test_KEY:SECRET https://api.razorpay.com/v1/plans \
  -d period=yearly -d interval=1 \
  -d 'item[name]=Bullscribe Annual' \
  -d item[amount]=1000000 -d item[currency]=INR
```

The **Lifetime** plan is a one-time Razorpay *order* — it needs no plan id.

### 4.3 Webhook

**Dashboard → Settings → Webhooks → Add New Webhook**

| Field | Value |
| --- | --- |
| URL | `https://yourdomain.com/api/webhooks/razorpay` |
| Secret | same value as `RAZORPAY_WEBHOOK_SECRET` |
| Active version | Latest |
| Events | `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.paused`, `subscription.resumed`, `subscription.cancelled`, `subscription.completed`, `subscription.updated`, `payment.captured`, `payment.failed` |

The handler rejects any request whose HMAC-SHA256 signature does not match
(`401`) and returns `500` when the database write fails so Razorpay retries.

> For local development use a tunnel (e.g. `ngrok http 3000`) and register that
> public URL as the webhook endpoint.

---

## 5. Environment variables

`.env.local` (see `.env.example` for a commented copy):

```bash
NEXT_PUBLIC_SUPABASE_URL=            # Supabase Project URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=       # anon key (browser-safe)
SUPABASE_SERVICE_ROLE_KEY=           # service role key (server only)

RAZORPAY_KEY_ID=                     # rzp_test_... / rzp_live_...
RAZORPAY_KEY_SECRET=                 # key secret
RAZORPAY_WEBHOOK_SECRET=             # webhook secret from §4.3
RAZORPAY_PLAN_ID_MONTHLY=            # plan_xxx
RAZORPAY_PLAN_ID_ANNUAL=             # plan_xxx

NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

**Never** expose `SUPABASE_SERVICE_ROLE_KEY` or `RAZORPAY_KEY_SECRET` to the
browser — they are only read inside route handlers / server actions.

---

## 6. Run it

```bash
npm run dev     # http://localhost:3000
npm run lint    # eslint
npm run build   # production build
npm run start   # serve the production build
```

---

## 7. Project structure

```
supabase/
  migrations/0001_init.sql     # tables, triggers, functions, RLS policies
  seed.sql                     # optional sample recommendations
src/
  proxy.js                     # Next 16 proxy (was middleware): session refresh + route guard
  app/
    layout.js                  # root layout, metadata, toaster
    page.js                    # landing page (route group (marketing))
    pricing/page.js
    (marketing)/layout.js      # site header/footer, auth-aware
    (auth)/                    # login, signup, forgot-password, reset-password
    auth/callback/route.js     # OAuth / email-link code exchange
    dashboard/                 # protected customer area
      layout.js                # header, sidebar, subscription badge
      page.js                  # overview
      recommendations/page.js  # gated stock picks
      subscription/page.js     # plan, cancel/upgrade, billing history
      settings/                # profile + password forms (server actions)
    admin/                     # protected admin area (role = admin)
      layout.js                # requireAdmin()
      page.js                  # stats + quick links
      users/                   # all users, roles, subscriptions, billing history
      coupons/                 # discount codes (create / delete = invalid)
      recommendations/         # table + server actions (create/update/delete/publish)
    api/
      checkout/route.js        # creates Razorpay subscription or order (coupon aware)
      coupons/validate/route.js# check a code against a plan
      payments/verify/route.js # verifies one-time checkout signature
      subscriptions/cancel/route.js
      webhooks/razorpay/route.js
    not-found.js · error.js
  components/
    ui/                        # shadcn/ui primitives
    marketing/                 # header, footer
    auth/                      # forms + Google button
    dashboard/                 # nav, user menu, settings forms, subscription manager
    admin/                     # nav, users table, coupon dialog/table, access panel, recommendation form/dialog/table
    checkout/                  # subscribe button + coupon field
    checkout/subscribe-button.js
  lib/
    plans.js                   # plan catalogue (prices, features, period helpers)
    coupons.js                 # coupon code normalising + discount maths
    auth.js                    # requireUser / requireAdmin / profile + subscription queries
    subscription.js            # status → UI state helpers
    subscription-sync.js       # mirrors Razorpay subscriptions into Supabase
    razorpay.js                # client + signature verification
    razorpay-checkout.js       # loads checkout.js and opens the modal (browser)
    supabase/{client,server,admin}.js
```

> **Next.js 16 note:** `middleware.js` is deprecated — this app uses
> `src/proxy.js` (Node runtime, single file, named `proxy` export).

---

## 8. Payment flows

### Recurring subscription

1. Client `POST /api/checkout` with `{ planCode }` → server verifies the session.
2. Server creates a Razorpay subscription and inserts a local row with
   `status = 'created'` (RLS only allows non-active statuses for users).
3. Browser opens Razorpay Checkout (`subscription_id`), on success redirects to
   `/dashboard/subscription?checkout=success`.
4. The subscription page pulls the live state from Razorpay if the webhook has
   not landed yet; the webhook then keeps it in sync for the whole lifecycle
   (`charged`, `paused`, `halted`, `cancelled`, `completed`, …).

### One-time payment (Lifetime)

1. `POST /api/checkout` → Razorpay **order** + local row `status = 'pending'`.
2. Checkout `handler` posts `razorpay_order_id | razorpay_payment_id |
   razorpay_signature` to `POST /api/payments/verify`.
3. Server recomputes `HMAC_SHA256(order_id|payment_id)` and only then activates
   the row (`payment.captured` webhook is a second, idempotent safety net).

### Coupons

1. **Admin → Coupons → New coupon** — code, `%` or flat ₹, optional expiry, and
   the scope:
   - **First billing cycle only** (default) — e.g. a ₹1,000 monthly plan with a
     ₹200-off coupon charges ₹1,000 for payment 1, refunds ₹200 automatically,
     and every later cycle bills ₹1,000.
   - **Every billing cycle** — the price stays discounted for the whole
     subscription.
2. The customer types the code into **“Have a coupon?”** next to the pay button;
   `POST /api/coupons/validate` returns the discount, scope and net price for
   that plan.
3. `/api/checkout` re-validates the code (service role — the table is
   admin-only), then:
   - **one-time plan** → the Razorpay order is created with the reduced amount;
   - **every-cycle coupon** → a discounted copy of the Razorpay plan is created
     once per coupon+plan (cached in `coupons.razorpay_plan_ids`) and
     subscribed to, so each cycle bills the discounted price;
   - **first-cycle coupon** → the subscription is created on the **normal**
     plan (`first_cycle_discount = true` on the row), and the
     `subscription.charged` / `payment.captured` webhook refunds
     `discount_amount` from the first successful payment
     (`razorpay.payments.refund`). The refund is idempotent against webhook
     retries and the subscription — including the UPI mandate — is never
     touched, so cycle 2 onwards bills the full price.
4. `coupon_code` + `discount_amount` are stored on the subscription row and
   shown in the customer's and the admin's billing history (with
   *refund due* / *refunded*).
5. **Delete** in the admin panel only sets `is_active = false` — the coupon
   stops working for new checkouts while existing subscriptions keep their
   terms (Restore re-enables it).

### Cancellation / plan change

- **Cancel at period end** → `razorpay.subscriptions.cancel(id, true)` — access
  continues until the paid period finishes, then `subscription.cancelled`
  finalises the row.
- **Cancel immediately** → `razorpay.subscriptions.cancel(id, false)`.
- **Change plan** → old subscription is cancelled at cycle end and a new
  checkout is started for the new plan (`cancelExisting: true`).

---

## 9. API reference

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/checkout` | session | Create a Razorpay subscription or order |
| `POST` | `/api/payments/verify` | session + signature | Activate a one-time payment |
| `POST` | `/api/subscriptions/cancel` | session | Cancel `cycle_end` / `immediate` |
| `POST` | `/api/webhooks/razorpay` | Razorpay signature | Sync billing events into Supabase |
| `POST` | `/api/coupons/validate` | session | Check a coupon code and return its discount for a plan |

All mutations are mirrored by **server actions** in
`src/app/admin/recommendations/actions.js` and
`src/app/dashboard/settings/actions.js`, each of which re-checks the user
inside the action (route protection in the proxy is only an optimistic guard).

---

## 10. Database & security model

| Table | Who can read | Who can write |
| --- | --- | --- |
| `profiles` | owner, admins | owner (own row, `role` changes blocked by trigger), **single-admin** rule in `0003_single_admin.sql`, trigger on signup |
| `subscriptions` | owner, admins | **server only** (service role) + owner insert of non-active rows |
| `stock_recommendations` | admins, or users with an **active** subscription (published rows only) | admins only |
| `coupons` | admins only (customers are validated server-side via the service role) | admins only |

Key invariants:

- `is_admin()` and `has_active_subscription()` are `SECURITY DEFINER` functions
  used inside policies, so gating lives in the database, not just in the UI.
- The customer dashboard additionally re-checks `state.isActive` before
  rendering picks — the paywall is not cosmetic.
- `service_role` is used exclusively inside route handlers (`src/lib/supabase/admin.js`).

---

## 11. Manual QA checklist

1. Sign up → confirm email → land on `/dashboard` with **No active plan**.
2. Open `/admin` — before promotion it shows the SQL to run; after running it,
   reload → the panel opens with `Overview`, `Users` and `Recommendations`.
3. Open `/pricing`, subscribe to Monthly with Razorpay test mode
   (UPI `success@razorpay` or card `4111 1111 1111 1111`).
4. `/dashboard/recommendations` unlocks and shows the seeded picks.
5. Cancel at period end → banner appears, `cancel_at_period_end` is set.
6. In **Admin → Users**, confirm both accounts are listed and only yours shows
   the `Admin` badge; publish a recommendation → it appears for the subscriber
   instantly.
7. Unpublish it → it disappears for subscribers (RLS).
8. In **Admin → Coupons**, create `SAVE20` (20%, first cycle only) → apply it at
   checkout → first charge is full price with the refund recorded after the
   webhook → cycle 2 bills the normal price → then delete the coupon and confirm
   a new checkout with it is rejected.
9. Fire a webhook with a bad signature → `401`, nothing written.

---

## 12. Deployment notes

- Deploy to Vercel (or any Node host) and set **all** environment variables.
- Set `NEXT_PUBLIC_SITE_URL` to your production origin.
- Update Supabase **URL Configuration** with the production Site URL + redirect
  patterns.
- Update the Razorpay webhook URL to production.
- Keep `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` in **Live Mode** for real
  billing.

---

## Disclaimer

Bullscribe ships as research/educational content — it is not personalised
investment advice. Past performance never guarantees future results.
