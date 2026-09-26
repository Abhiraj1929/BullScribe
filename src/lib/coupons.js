/**
 * Coupon helpers — pure functions, safe to import on client and server.
 * The coupon rows themselves are admin-only (RLS); customers never read the
 * table, the server validates the code through the service-role client.
 */

/** Codes are stored uppercase and trimmed: " save20 " -> "SAVE20". */
export function normalizeCouponCode(value) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, '')
    .toUpperCase();
}

/** Why a coupon cannot be used right now (null reason = usable). */
export function couponProblem(coupon) {
  if (!coupon) return 'Coupon not found.';
  if (!coupon.is_active) return 'This coupon is no longer valid.';
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
    return 'This coupon has expired.';
  }
  return null;
}

/**
 * Discount for a price, in paise. Flat coupons are capped just below the
 * price so at least ₹1 remains payable (Razorpay rejects zero-value payments).
 */
export function discountFor(coupon, pricePaise) {
  const value = Number(coupon.discount_value);
  const raw =
    coupon.discount_type === 'percent'
      ? Math.round((pricePaise * value) / 100)
      : Math.round(value * 100);

  return Math.max(0, Math.min(raw, pricePaise - 100));
}

/** "20% off" / "₹500 off" */
export function couponLabel(coupon) {
  const value = Number(coupon.discount_value);
  return coupon.discount_type === 'percent'
    ? `${value}% off`
    : `₹${value.toLocaleString('en-IN')} off`;
}

/** Does the discount cover every cycle, or only the first one? */
export function couponAppliesTo(coupon) {
  return coupon?.applies_to === 'first_cycle' ? 'first_cycle' : 'all_cycles';
}

/** Short scope hint for the UI: "first cycle only" / "every cycle" */
export function couponScopeLabel(coupon) {
  return couponAppliesTo(coupon) === 'first_cycle'
    ? 'first billing cycle only'
    : 'every billing cycle';
}
