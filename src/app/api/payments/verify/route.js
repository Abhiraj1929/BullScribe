import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { verifyCheckoutSignature } from '@/lib/razorpay';
import { planPeriodDays } from '@/lib/plans';

/**
 * POST /api/payments/verify
 * Confirms a one-time Razorpay checkout (order + payment signature) and
 * activates the entitlement in Supabase.
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body || {};

  if (!verifyCheckoutSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature })) {
    return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 });
  }

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  const { data: row } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('razorpay_order_id', razorpay_order_id)
    .maybeSingle();

  if (!row || row.user_id !== user.id) {
    return NextResponse.json({ error: 'Payment not found.' }, { status: 404 });
  }

  const days = planPeriodDays(row.plan_code);
  const now = new Date();
  const periodEnd = days ? new Date(now.getTime() + days * 24 * 60 * 60 * 1000) : null;

  const admin = createSupabaseAdmin();
  const { error: updateError } = await admin
    .from('subscriptions')
    .update({
      status: 'active',
      razorpay_payment_id,
      current_period_start: now.toISOString(),
      current_period_end: periodEnd ? periodEnd.toISOString() : null,
      cancel_at_period_end: false,
    })
    .eq('razorpay_order_id', razorpay_order_id);

  if (updateError) {
    console.error('[payments/verify] update failed:', updateError.message);
    return NextResponse.json({ error: 'Could not activate access.' }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: 'active' });
}
