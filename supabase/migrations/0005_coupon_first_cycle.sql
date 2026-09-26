-- ============================================================================
-- Bullscribe — First-cycle-only coupons
--   * coupons.applies_to = 'first_cycle' | 'all_cycles'
--   * a first-cycle coupon is charged at full price and refunded
--     automatically after the first successful payment (webhook), so the
--     subscription (and the UPI mandate) stays untouched and every later
--     cycle bills the normal price.
--
-- How to run:
--   Supabase Dashboard > SQL Editor > New query > paste this file > Run
-- ============================================================================

alter table public.coupons
  add column if not exists applies_to text not null default 'all_cycles';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'coupons_applies_to_valid'
  ) then
    alter table public.coupons
      add constraint coupons_applies_to_valid
      check (applies_to in ('first_cycle', 'all_cycles'));
  end if;
end $$;

-- Subscription bookkeeping for the auto-refund -----------------------------
alter table public.subscriptions
  add column if not exists first_cycle_discount boolean not null default false;
alter table public.subscriptions
  add column if not exists first_cycle_refunded boolean not null default false;
alter table public.subscriptions
  add column if not exists first_cycle_refund_id text;

comment on column public.subscriptions.first_cycle_discount is
  'True when the coupon only discounts the first billing cycle (refund owed after charge 1).';
comment on column public.subscriptions.first_cycle_refunded is
  'Set once the auto-refund for that first charge has been issued.';
