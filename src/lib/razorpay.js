import crypto from 'node:crypto';
import Razorpay from 'razorpay';

let cachedInstance = null;

/**
 * Lazily build the Razorpay client so that a missing key never breaks
 * `next build` (it only fails when a payment route is actually hit).
 */
export function getRazorpay() {
  if (cachedInstance) return cachedInstance;

  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;

  if (!key_id || !key_secret) {
    throw new Error(
      'Missing RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET environment variables.'
    );
  }

  cachedInstance = new Razorpay({ key_id, key_secret });
  return cachedInstance;
}

export function getRazorpayKeyId() {
  const key_id = process.env.RAZORPAY_KEY_ID;
  if (!key_id) {
    throw new Error('Missing RAZORPAY_KEY_ID environment variable.');
  }
  return key_id;
}

/** Constant-time compare that tolerates different lengths (never throws). */
function safeCompare(expected, actual) {
  const expectedBuffer = Buffer.from(String(expected), 'utf8');
  const actualBuffer = Buffer.from(String(actual ?? ''), 'utf8');
  if (expectedBuffer.length !== actualBuffer.length) return false;
  return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
}

/** `x-razorpay-signature` on every webhook delivery. */
export function verifyWebhookSignature(rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;

  const expected = crypto
    .createHmac('sha256', secret)
    .update(rawBody, 'utf8')
    .digest('hex');

  return safeCompare(expected, signature);
}

/** Signature returned to the browser after a checkout (order payments). */
export function verifyCheckoutSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  return safeCompare(expected, razorpay_signature);
}

/** ISO string helper — Razorpay sends unix timestamps. */
export function fromUnix(seconds) {
  if (!seconds) return null;
  return new Date(seconds * 1000).toISOString();
}

/**
 * Coupons need a discounted price, and Razorpay subscriptions take their
 * amount from the plan — so create (once) a discounted copy of the plan and
 * subscribe to that. The id is cached on the coupon row by the caller.
 */
export async function createDiscountedPlan({ basePlanId, name, currency, couponCode, amountPaise }) {
  const razorpay = getRazorpay();
  const base = await razorpay.plans.fetch(basePlanId);

  const created = await razorpay.plans.create({
    period: base.period,
    interval: base.interval,
    amount: amountPaise,
    currency: currency || base.currency,
    name,
    notes: { app: 'Bullscribe', coupon_code: couponCode },
  });

  return created.id;
}
