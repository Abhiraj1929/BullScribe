import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { getRazorpay, fromUnix } from '@/lib/razorpay';

/**
 * POST /api/subscriptions/cancel
 * body: { mode?: 'cycle_end' | 'immediate', subscriptionId?: string }
 *
 * 'cycle_end' (default) keeps access until the paid period finishes.
 * 'immediate' stops the subscription right away.
 */
export async function POST(request) {
  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const mode = body.mode === 'immediate' ? 'immediate' : 'cycle_end';

  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'You must be signed in.' }, { status: 401 });
  }

  let query = supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (body.subscriptionId) {
    query = query.eq('razorpay_subscription_id', body.subscriptionId);
  }

  const { data: rows } = await query;
  const row = rows?.[0];

  if (!row) {
    return NextResponse.json({ error: 'No subscription found.' }, { status: 404 });
  }

  if (!row.razorpay_subscription_id) {
    return NextResponse.json(
      { error: 'This is a one-time purchase and cannot be canceled.' },
      { status: 400 }
    );
  }

  if (row.status === 'cancelled' || row.cancel_at_period_end) {
    return NextResponse.json(
      { error: 'This subscription is already scheduled to end.' },
      { status: 409, code: 'already_cancelled' }
    );
  }

  try {
    const razorpay = getRazorpay();
    const cancelAtCycleEnd = mode === 'cycle_end';
    const subscription = await razorpay.subscriptions.cancel(
      row.razorpay_subscription_id,
      cancelAtCycleEnd
    );

    const admin = createSupabaseAdmin();
    const { error: updateError } = await admin
      .from('subscriptions')
      .update({
        status: subscription.status ?? row.status,
        cancel_at_period_end: cancelAtCycleEnd,
        current_period_start: fromUnix(subscription.current_start) ?? row.current_period_start,
        current_period_end: fromUnix(subscription.current_end) ?? row.current_period_end,
      })
      .eq('razorpay_subscription_id', row.razorpay_subscription_id);

    if (updateError) throw updateError;

    return NextResponse.json({
      ok: true,
      cancelAtPeriodEnd: cancelAtCycleEnd,
      status: subscription.status,
    });
  } catch (error) {
    console.error('[subscriptions/cancel] failed:', error?.message || error);
    return NextResponse.json(
      { error: 'Could not cancel the subscription. Please try again.' },
      { status: 502 }
    );
  }
}
