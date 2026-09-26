import Link from 'next/link';
import {
  AlertCircle,
  BadgeCheck,
  CalendarRange,
  CreditCard,
  ExternalLink,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser, getLatestSubscription } from '@/lib/auth';
import { getSubscriptionState, formatDateTime, formatDate } from '@/lib/subscription';
import { getPlan, PLANS, formatINR } from '@/lib/plans';
import { createSupabaseAdmin } from '@/lib/supabase/admin';
import { syncRazorpaySubscription } from '@/lib/subscription-sync';
import { SubscriptionManager } from '@/components/dashboard/subscription-manager';

export const metadata = { title: 'Subscription' };
export const dynamic = 'force-dynamic';

const TONE_CLASSES = {
  success: 'bg-emerald-600/10 text-emerald-700',
  warning: 'bg-amber-500/15 text-amber-700',
  muted: 'bg-muted text-muted-foreground',
};

const PENDING_STATUSES = ['created', 'pending', 'authenticated'];

export default async function SubscriptionPage({ searchParams }) {
  const params = await searchParams;
  const checkoutSuccess = params?.checkout === 'success';

  const { supabase, user } = await requireUser('/dashboard/subscription');

  let subscription = await getLatestSubscription(supabase, user.id);

  // A checkout can finish before the webhook lands — pull the truth from
  // Razorpay so the dashboard never shows a stale state.
  if (
    subscription?.razorpay_subscription_id &&
    PENDING_STATUSES.includes(subscription.status)
  ) {
    try {
      const synced = await syncRazorpaySubscription(createSupabaseAdmin(), {
        razorpaySubscriptionId: subscription.razorpay_subscription_id,
        userId: user.id,
        planCode: subscription.plan_code,
      });
      if (synced) subscription = synced;
    } catch (error) {
      console.error('[subscription] sync failed:', error?.message || error);
    }
  }

  const state = getSubscriptionState(subscription);
  const plan = subscription ? getPlan(subscription.plan_code) : null;

  const { data: history } = await supabase
    .from('subscriptions')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Subscription</h1>
        <p className="text-sm text-muted-foreground">
          Manage billing, switch plans and review payment history.
        </p>
      </div>

      {checkoutSuccess ? (
        <div className="flex items-start gap-3 rounded-xl border border-emerald-600/30 bg-emerald-600/10 p-4">
          <BadgeCheck className="mt-0.5 size-5 shrink-0 text-emerald-700" />
          <div>
            <p className="font-medium text-emerald-800">Payment successful</p>
            <p className="text-sm text-emerald-700">
              Your plan is activating — recommendations unlock as soon as the
              payment is confirmed (usually within seconds).
            </p>
          </div>
        </div>
      ) : null}

      {!subscription ? (
        <Card>
          <CardContent className="p-8 text-center">
            <CreditCard className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 font-medium">No subscription yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Pick a plan to unlock every published recommendation.
            </p>
            <div className="mt-5">
              <Button render={<Link href="/pricing" />} nativeButton={false}>View plans</Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Current plan</CardTitle>
                <Badge className={TONE_CLASSES[state.tone] || TONE_CLASSES.muted}>
                  {state.label}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-end justify-between gap-4">
                  <div>
                    <p className="text-2xl font-semibold tracking-tight">
                      {plan?.name || subscription.plan_code}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {plan?.billingLabel || subscription.razorpay_plan_id}
                    </p>
                  </div>
                  <p className="text-right text-sm text-muted-foreground">
                    {subscription.status === 'created' ||
                    subscription.status === 'pending' ? (
                      <span className="text-amber-700">Awaiting payment</span>
                    ) : (
                      <>
                        {plan ? formatINR(plan.price) : ''}
                        <br />
                        {plan?.type === 'one_time' ? 'paid once' : 'per cycle'}
                      </>
                    )}
                  </p>
                </div>

                <dl className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-muted/60 p-3">
                    <dt className="text-xs text-muted-foreground">Started</dt>
                    <dd className="mt-1 text-sm font-medium">
                      {formatDate(subscription.current_period_start || subscription.created_at)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-3">
                    <dt className="text-xs text-muted-foreground">
                      {subscription.current_period_end ? 'Renews / ends' : 'Access'}
                    </dt>
                    <dd className="mt-1 text-sm font-medium">
                      {subscription.current_period_end
                        ? formatDate(subscription.current_period_end)
                        : 'Lifetime'}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-muted/60 p-3">
                    <dt className="text-xs text-muted-foreground">Razorpay ID</dt>
                    <dd className="mt-1 truncate text-sm font-medium">
                      {subscription.razorpay_subscription_id ||
                        subscription.razorpay_order_id ||
                        '—'}
                    </dd>
                  </div>
                </dl>

                {subscription.cancel_at_period_end ? (
                  <p className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-800">
                    <AlertCircle className="mt-0.5 size-4 shrink-0" />
                    This subscription is set to end at the end of the billing
                    period — no further auto-debits will be made.
                  </p>
                ) : null}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Billing details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Billing cycle</span>
                  <span className="font-medium">
                    {plan?.type === 'one_time'
                      ? 'One-time'
                      : plan?.interval === 'year'
                        ? 'Annual'
                        : 'Monthly'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Payment partner</span>
                  <span className="flex items-center gap-1 font-medium">
                    Razorpay
                    <ExternalLink className="size-3.5 text-muted-foreground" />
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Days remaining</span>
                  <span className="font-medium">
                    {state.isActive
                      ? state.daysRemaining !== null
                        ? state.daysRemaining
                        : 'Unlimited'
                      : '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">Last updated</span>
                  <span className="font-medium">
                    {formatDateTime(subscription.updated_at)}
                  </span>
                </div>
                <p className="pt-2 text-xs text-muted-foreground">
                  Invoices are emailed by Razorpay for every successful charge.
                </p>
              </CardContent>
            </Card>
          </div>

          <SubscriptionManager
            plans={PLANS}
            currentPlanCode={subscription.plan_code}
            canManageRecurring={
              Boolean(subscription.razorpay_subscription_id) &&
              subscription.status !== 'cancelled'
            }
            isOneTime={!subscription.razorpay_subscription_id}
            hasSubscription={Boolean(subscription.razorpay_subscription_id)}
          />
        </>
      )}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Subscription history</CardTitle>
          <CalendarRange className="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {!history || history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No billing records yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Plan</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Coupon</th>
                    <th className="px-3 py-2 font-medium">Started</th>
                    <th className="px-3 py-2 font-medium">Period end</th>
                    <th className="px-3 py-2 font-medium">Reference</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((row) => {
                    const rowPlan = getPlan(row.plan_code);
                    const rowState = getSubscriptionState(row);
                    return (
                      <tr key={row.id} className="border-b border-border last:border-0">
                        <td className="px-3 py-2.5">{rowPlan?.name || row.plan_code}</td>
                        <td className="px-3 py-2.5">
                          <Badge
                            variant="outline"
                            className={TONE_CLASSES[rowState.tone] || ''}
                          >
                            {rowState.label}
                          </Badge>
                        </td>
                        <td className="px-3 py-2.5">
                          {row.coupon_code ? (
                            <span className="font-medium text-emerald-700">
                              {row.coupon_code}
                              {row.discount_amount
                                ? ` −₹${Number(row.discount_amount).toLocaleString('en-IN')}`
                                : ''}
                              {row.first_cycle_discount
                                ? row.first_cycle_refunded
                                  ? ' (refunded)'
                                  : ' (refund due)'
                                : ''}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">
                          {formatDate(row.created_at)}
                        </td>
                        <td className="px-3 py-2.5 text-muted-foreground">
                          {row.current_period_end ? formatDate(row.current_period_end) : '—'}
                        </td>
                        <td className="max-w-[12rem] truncate px-3 py-2.5 text-muted-foreground">
                          {row.razorpay_subscription_id || row.razorpay_order_id || '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
