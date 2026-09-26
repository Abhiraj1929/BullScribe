import { NextResponse } from 'next/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { applySubscriptionEvent, mapRazorpaySubscription } from '@/lib/subscription-sync';
import { planPeriodDays } from '@/lib/plans';

/**
 * POST /api/webhooks/razorpay
 *
 * Razorpay signature-verifies nothing for you — we check
 * `x-razorpay-signature` (HMAC-SHA256 of the RAW body) before trusting a word.
 * Every successful write here mirrors a billing event into Supabase.
 */

const SUBSCRIPTION_EVENTS = new Set([
  'subscription.activated',
  'subscription.charged',
  'subscription.pending',
  'subscription.halted',
  'subscription.paused',
  'subscription.resumed',
  'subscription.cancelled',
  'subscription.completed',
  'subscription.updated',
  'subscription.authenticated',
  'subscription.deactivated',
]);

async function handleSubscriptionEvent(admin, payload) {
  const subscription = payload?.subscription?.entity;
  if (!subscription?.id) return;

  const { data: existing } = await admin
    .from('subscriptions')
    .select('*')
    .eq('razorpay_subscription_id', subscription.id)
    .maybeSingle();

  const userId = existing?.user_id || subscription.notes?.user_id;
  const planCode = existing?.plan_code || subscription.notes?.plan_code;

  if (existing) {
    await applySubscriptionEvent(admin, subscription, {
      plan_code: existing.plan_code,
      cancel_at_period_end:
        existing.cancel_at_period_end ||
        subscription.status === 'cancelled' ||
        subscription.status === 'completed',
    });
    return;
  }

  if (!userId) {
    console.warn('[webhook] subscription %s has no local row, skipping', subscription.id);
    return;
  }

  const { error } = await admin.from('subscriptions').insert({
    user_id: userId,
    plan_code: planCode || 'monthly',
    ...mapRazorpaySubscription(subscription),
  });
  if (error) throw error;
}

async function handlePaymentEvent(admin, payload, { failed = false } = {}) {
  const payment = payload?.payment?.entity;
  if (!payment?.id) return;

  const orderId = payment.order_id;
  if (!orderId) return;

  const { data: row } = await admin
    .from('subscriptions')
    .select('*')
    .eq('razorpay_order_id', orderId)
    .maybeSingle();

  if (!row) return; // not a payment created by this app

  if (failed) {
    await admin
      .from('subscriptions')
      .update({ status: 'failed', razorpay_payment_id: payment.id })
      .eq('razorpay_order_id', orderId);
    return;
  }

  if (row.status === 'active') return; // already activated by /api/payments/verify

  const days = planPeriodDays(row.plan_code);
  const now = new Date();
  const periodEnd = days ? new Date(now.getTime() + days * 24 * 60 * 60 * 1000) : null;

  const { error } = await admin
    .from('subscriptions')
    .update({
      status: 'active',
      razorpay_payment_id: payment.id,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd ? periodEnd.toISOString() : null,
    })
    .eq('razorpay_order_id', orderId);

  if (error) throw error;
}

export async function POST(request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get('x-razorpay-signature');

    if (!verifyWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    let event;
    try {
      event = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ error: 'Malformed payload' }, { status: 400 });
    }

    const admin = createSupabaseAdmin();
    const type = event?.event;

    if (type && SUBSCRIPTION_EVENTS.has(type)) {
      await handleSubscriptionEvent(admin, event.payload);
    } else if (type === 'payment.captured') {
      await handlePaymentEvent(admin, event.payload);
    } else if (type === 'payment.failed') {
      await handlePaymentEvent(admin, event.payload, { failed: true });
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[webhook] handler failed:', error?.message || error);
    // Non-2xx makes Razorpay retry — that is exactly what we want.
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 });
  }
}
