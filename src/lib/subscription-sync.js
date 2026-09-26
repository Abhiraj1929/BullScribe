import { getRazorpay, fromUnix } from '@/lib/razorpay';

/**
 * Keeps the `subscriptions` table in sync with Razorpay. All writes go
 * through the service-role client (webhooks / API routes), never the browser.
 */

const SYNCABLE_STATUSES = new Set([
  'created',
  'authenticated',
  'active',
  'pending',
  'halted',
  'paused',
  'cancelled',
  'completed',
  'expired',
  'failed',
]);

/** Normalise a Razorpay subscription object into our table shape. */
export function mapRazorpaySubscription(subscription, overrides = {}) {
  const status = SYNCABLE_STATUSES.has(subscription.status)
    ? subscription.status
    : 'pending';

  return {
    razorpay_subscription_id: subscription.id,
    razorpay_plan_id: subscription.plan_id,
    status,
    current_period_start: fromUnix(subscription.current_start) ?? null,
    current_period_end: fromUnix(subscription.current_end) ?? null,
    ...overrides,
  };
}

/**
 * Fetch the live subscription from Razorpay and write it to Supabase.
 * Returns the mapped row, or null when Razorpay does not know it (yet).
 */
export async function syncRazorpaySubscription(admin, {
  razorpaySubscriptionId,
  userId,
  planCode,
}) {
  if (!razorpaySubscriptionId) return null;

  const razorpay = getRazorpay();
  const subscription = await razorpay.subscriptions.fetch(razorpaySubscriptionId);

  const patch = mapRazorpaySubscription(subscription, {
    user_id: userId,
    plan_code: planCode,
  });

  const { data, error } = await admin
    .from('subscriptions')
    .upsert(patch, { onConflict: 'razorpay_subscription_id' })
    .select('*')
    .single();

  if (error) throw error;
  return data;
}

/** Apply a webhook payload (already signature-verified) to Supabase. */
export async function applySubscriptionEvent(admin, subscriptionPayload, extra = {}) {
  const patch = mapRazorpaySubscription(subscriptionPayload, extra);

  const { data, error } = await admin
    .from('subscriptions')
    .update(patch)
    .eq('razorpay_subscription_id', subscriptionPayload.id)
    .select('*');

  if (error) throw error;
  return data ?? [];
}
