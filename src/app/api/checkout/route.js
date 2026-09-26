import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { getPlan, planAmountInPaise, planTotalCount } from '@/lib/plans';
import { getRazorpay, getRazorpayKeyId } from '@/lib/razorpay';
import { getSubscriptionState } from '@/lib/subscription';

/**
 * POST /api/checkout
 * body: { planCode: 'monthly' | 'annual' | 'lifetime', cancelExisting?: boolean }
 *
 * Creates either
 *   - a Razorpay *subscription* (recurring plans), or
 *   - a Razorpay *order* (one-time plans)
 * and records a pending row in `subscriptions` (RLS allows the signed-in user
 * to insert rows that are not active yet).
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const plan = getPlan(String(body?.planCode || ''));
  if (!plan) {
    return NextResponse.json({ error: 'Unknown plan.' }, { status: 400 });
  }

  try {
    const razorpay = getRazorpay();
    const keyId = getRazorpayKeyId();

    const { data: existingRows } = await supabase
      .from('subscriptions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    const activeSubscription = (existingRows || []).find(
      (row) => getSubscriptionState(row).isActive
    );

    if (
      plan.type === 'subscription' &&
      activeSubscription &&
      activeSubscription.plan_code === plan.code
    ) {
      return NextResponse.json(
        { error: 'You are already on this plan.' },
        { status: 409, code: 'already_subscribed' }
      );
    }

    // ---- one-time payment (Lifetime) -------------------------------------
    if (plan.type === 'one_time') {
      const order = await razorpay.orders.create({
        amount: planAmountInPaise(plan),
        currency: plan.currency,
        receipt: `rcpt_${user.id.slice(0, 8)}_${Date.now()}`,
        notes: { user_id: user.id, plan_code: plan.code, app: 'alphapicks' },
      });

      const { error: insertError } = await supabase.from('subscriptions').insert({
        user_id: user.id,
        razorpay_order_id: order.id,
        razorpay_plan_id: `one_time_${plan.code}`,
        plan_code: plan.code,
        status: 'pending',
        current_period_start: null,
        current_period_end: null,
      });

      if (insertError) throw insertError;

      return NextResponse.json({
        ok: true,
        type: 'one_time',
        key: keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        plan: { code: plan.code, name: plan.name },
        user: { name: user.user_metadata?.full_name, email: user.email },
      });
    }

    // ---- recurring subscription ------------------------------------------
    const razorpayPlanId = process.env[plan.razorpayPlanIdEnv];
    if (!razorpayPlanId) {
      return NextResponse.json(
        {
          error: `Missing environment variable ${plan.razorpayPlanIdEnv}. Create the plan in the Razorpay dashboard first.`,
        },
        { status: 500 }
      );
    }

    // Upgrade / downgrade: stop the old plan at the end of its cycle.
    if (body?.cancelExisting && activeSubscription?.razorpay_subscription_id) {
      try {
        await razorpay.subscriptions.cancel(
          activeSubscription.razorpay_subscription_id,
          true
        );
        await createSupabaseAdmin()
          .from('subscriptions')
          .update({ cancel_at_period_end: true })
          .eq('razorpay_subscription_id', activeSubscription.razorpay_subscription_id);
      } catch {
        // Non-fatal: the new subscription can still be created.
      }
    }

    const subscription = await razorpay.subscriptions.create({
      plan_id: razorpayPlanId,
      customer_notify: 1,
      total_count: planTotalCount(plan),
      notes: { user_id: user.id, plan_code: plan.code, app: 'alphapicks' },
    });

    const { error: insertError } = await supabase.from('subscriptions').insert({
      user_id: user.id,
      razorpay_subscription_id: subscription.id,
      razorpay_plan_id: razorpayPlanId,
      plan_code: plan.code,
      status: 'created',
    });

    if (insertError) throw insertError;

    return NextResponse.json({
      ok: true,
      type: 'subscription',
      key: keyId,
      subscriptionId: subscription.id,
      plan: { code: plan.code, name: plan.name },
      user: { name: user.user_metadata?.full_name, email: user.email },
    });
  } catch (error) {
    console.error('[checkout] failed:', error?.message || error);
    return NextResponse.json(
      { error: 'Could not start checkout. Please try again.' },
      { status: 500 }
    );
  }
}
