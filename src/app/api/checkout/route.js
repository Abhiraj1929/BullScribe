import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { getPlan, planAmountInPaise, planTotalCount } from '@/lib/plans';
import { getRazorpay, getRazorpayKeyId, createDiscountedPlan } from '@/lib/razorpay';
import { getSubscriptionState } from '@/lib/subscription';
import { normalizeCouponCode, couponProblem, discountFor, couponAppliesTo } from '@/lib/coupons';

/**
 * POST /api/checkout
 * body: { planCode: 'monthly' | 'annual' | 'lifetime', cancelExisting?: boolean,
 *         couponCode?: 'SAVE20' }
 *
 * Creates either
 *   - a Razorpay *subscription* (recurring plans), or
 *   - a Razorpay *order* (one-time plans)
 * and records a pending row in `subscriptions` (RLS allows the signed-in user
 * to insert rows that are not active yet).
 *
 * A valid coupon lowers the charged amount and is stored on the row
 * (`coupon_code`, `discount_amount`). Scope depends on the coupon:
 *   - `all_cycles`  -> a discounted copy of the Razorpay plan is subscribed
 *     to, so every billing cycle bills the discounted price; and
 *   - `first_cycle` -> the subscription is created at the normal price and
 *     the webhook refunds the discount after the first successful charge
 *     (subscription + UPI mandate stay untouched, cycle 2+ bills full price).
 * One-time plans are simply charged at the discounted amount.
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

  // ---- optional coupon ---------------------------------------------------
  const couponCode = normalizeCouponCode(body?.couponCode);
  let coupon = null;
  let discountPaise = 0;

  if (couponCode) {
    const { data: couponRow } = await createSupabaseAdmin()
      .from('coupons')
      .select('*')
      .eq('code', couponCode)
      .maybeSingle();

    const problem = couponProblem(couponRow);
    if (problem) {
      return NextResponse.json({ error: problem }, { status: 400 });
    }

    discountPaise = discountFor(couponRow, planAmountInPaise(plan));
    if (discountPaise <= 0) {
      return NextResponse.json(
        { error: 'This coupon does not reduce the price of that plan.' },
        { status: 400 }
      );
    }

    coupon = couponRow;
  }

  const pricePaise = planAmountInPaise(plan);
  const payablePaise = pricePaise - discountPaise;

  // First-cycle coupons (recurring plans only) charge the normal price now
  // and get refunded the discount after charge 1 — see the webhook.
  const firstCycleOnly =
    Boolean(coupon) &&
    couponAppliesTo(coupon) === 'first_cycle' &&
    plan.type === 'subscription';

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

    const couponColumns = coupon
      ? {
          coupon_code: coupon.code,
          discount_amount: Number((discountPaise / 100).toFixed(2)),
          first_cycle_discount: firstCycleOnly,
        }
      : { coupon_code: null, discount_amount: null, first_cycle_discount: false };

    const couponResponse = coupon
      ? {
          code: coupon.code,
          discountPaise,
          appliesTo: couponAppliesTo(coupon),
          refundAfterFirstCharge: firstCycleOnly,
        }
      : null;

    // ---- one-time payment (Lifetime) -------------------------------------
    if (plan.type === 'one_time') {
      const order = await razorpay.orders.create({
        amount: payablePaise,
        currency: plan.currency,
        receipt: `rcpt_${user.id.slice(0, 8)}_${Date.now()}`,
        notes: { user_id: user.id, plan_code: plan.code, app: 'Bullscribe' },
      });

      const { error: insertError } = await supabase.from('subscriptions').insert({
        user_id: user.id,
        razorpay_order_id: order.id,
        razorpay_plan_id: `one_time_${plan.code}`,
        plan_code: plan.code,
        status: 'pending',
        current_period_start: null,
        current_period_end: null,
        ...couponColumns,
      });

      if (insertError) throw insertError;

      return NextResponse.json({
        ok: true,
        type: 'one_time',
        key: keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        coupon: couponResponse,
        plan: { code: plan.code, name: plan.name },
        user: { name: user.user_metadata?.full_name, email: user.email },
      });
    }

    // ---- recurring subscription ------------------------------------------
    const basePlanId = process.env[plan.razorpayPlanIdEnv];
    if (!basePlanId) {
      return NextResponse.json(
        {
          error: `Missing environment variable ${plan.razorpayPlanIdEnv}. Create the plan in the Razorpay dashboard first.`,
        },
        { status: 500 }
      );
    }

    // `all_cycles` coupons subscribe to a discounted copy of the plan
    // (created once per coupon + plan, then cached on the coupon row).
    // `first_cycle` coupons stay on the normal plan — the refund path in the
    // webhook handles their discount instead.
    let razorpayPlanId = basePlanId;
    if (coupon && !firstCycleOnly) {
      razorpayPlanId = coupon.razorpay_plan_ids?.[plan.code] ?? null;

      if (!razorpayPlanId) {
        razorpayPlanId = await createDiscountedPlan({
          basePlanId,
          name: `Bullscribe ${plan.name} [${coupon.code}]`,
          currency: plan.currency,
          couponCode: coupon.code,
          amountPaise: payablePaise,
        });

        await createSupabaseAdmin()
          .from('coupons')
          .update({
            razorpay_plan_ids: { ...(coupon.razorpay_plan_ids || {}), [plan.code]: razorpayPlanId },
          })
          .eq('id', coupon.id);
      }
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
      notes: { user_id: user.id, plan_code: plan.code, app: 'Bullscribe' },
    });

    const { error: insertError } = await supabase.from('subscriptions').insert({
      user_id: user.id,
      razorpay_subscription_id: subscription.id,
      razorpay_plan_id: razorpayPlanId,
      plan_code: plan.code,
      status: 'created',
      ...couponColumns,
    });

    if (insertError) throw insertError;

    return NextResponse.json({
      ok: true,
      type: 'subscription',
      key: keyId,
      subscriptionId: subscription.id,
      coupon: couponResponse,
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
