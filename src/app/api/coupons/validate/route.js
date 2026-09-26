import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { getPlan, planAmountInPaise } from '@/lib/plans';
import {
  normalizeCouponCode,
  couponProblem,
  discountFor,
  couponLabel,
  couponAppliesTo,
  couponScopeLabel,
} from '@/lib/coupons';

/**
 * POST /api/coupons/validate
 * body: { code: 'SAVE20', planCode: 'monthly' }
 *
 * Returns the discount a code would grant on that plan, or a 400 with the
 * reason it cannot be used. Coupons are admin-only rows, so the lookup goes
 * through the service-role client.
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

  const code = normalizeCouponCode(body?.code);
  if (!code) {
    return NextResponse.json({ error: 'Enter a coupon code.' }, { status: 400 });
  }

  const { data: coupon } = await createSupabaseAdmin()
    .from('coupons')
    .select('*')
    .eq('code', code)
    .maybeSingle();

  const problem = couponProblem(coupon);
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 400 });
  }

  const pricePaise = planAmountInPaise(plan);
  const discountPaise = discountFor(coupon, pricePaise);

  if (discountPaise <= 0) {
    return NextResponse.json(
      { error: 'This coupon does not reduce the price of that plan.' },
      { status: 400 }
    );
  }

  return NextResponse.json({
    ok: true,
    code: coupon.code,
    label: couponLabel(coupon),
    appliesTo: couponAppliesTo(coupon),
    scopeLabel: couponScopeLabel(coupon),
    planCode: plan.code,
    pricePaise,
    discountPaise,
    payablePaise: pricePaise - discountPaise,
  });
}
