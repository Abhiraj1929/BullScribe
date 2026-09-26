-- ============================================================================
-- Bullscribe — Coupons
--   * admin-created discount codes applied at checkout
--   * deleting a coupon marks it invalid (soft delete, is_active = false)
--   * only admins can read/write coupons — customers are validated by the
--     server through the service role (/api/coupons/validate, /api/checkout)
--   * subscriptions remember which coupon produced which discount
--
-- How to run:
--   Supabase Dashboard > SQL Editor > New query > paste this file > Run
-- ============================================================================

create table if not exists public.coupons (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null unique,
  discount_type      text not null check (discount_type in ('percent', 'flat')),
  discount_value     numeric(10, 2) not null check (discount_value > 0),
  expires_at         timestamptz,
  is_active          boolean not null default true,
  -- plan_code -> discounted Razorpay plan id (created on first use, cached)
  razorpay_plan_ids  jsonb not null default '{}'::jsonb,
  created_by         uuid references auth.users (id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint coupons_percent_within_limit
    check (discount_type <> 'percent' or discount_value <= 100)
);

comment on table public.coupons is
  'Discount codes. is_active = false means invalid (deleted from the admin panel).';

create index if not exists coupons_is_active_idx on public.coupons (is_active);

drop trigger if exists coupons_set_updated_at on public.coupons;
create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

-- The subscription remembers its coupon -----------------------------------
alter table public.subscriptions add column if not exists coupon_code text;
alter table public.subscriptions add column if not exists discount_amount numeric(12, 2);

comment on column public.subscriptions.coupon_code is 'Coupon applied at checkout (uppercase code).';
comment on column public.subscriptions.discount_amount is 'Discount granted, in INR (not paise).';

-- Row Level Security -------------------------------------------------------
alter table public.coupons enable row level security;

drop policy if exists "coupons_select_admin" on public.coupons;
create policy "coupons_select_admin"
  on public.coupons for select
  to authenticated
  using (public.is_admin());

drop policy if exists "coupons_insert_admin" on public.coupons;
create policy "coupons_insert_admin"
  on public.coupons for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "coupons_update_admin" on public.coupons;
create policy "coupons_update_admin"
  on public.coupons for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "coupons_delete_admin" on public.coupons;
create policy "coupons_delete_admin"
  on public.coupons for delete
  to authenticated
  using (public.is_admin());

-- Grants (0001 ran before this table existed) ------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant select, insert, update, delete on public.coupons to authenticated, service_role;
