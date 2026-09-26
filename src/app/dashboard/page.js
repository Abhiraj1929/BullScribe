import Link from 'next/link';
import {
  ArrowRight,
  CreditCard,
  LineChart,
  Lock,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireUser, getProfile, getLatestSubscription } from '@/lib/auth';
import { getSubscriptionState, formatDate } from '@/lib/subscription';
import { getPlan } from '@/lib/plans';
import { SubscribeButton } from '@/components/checkout/subscribe-button';

export const metadata = { title: 'Overview' };
export const dynamic = 'force-dynamic';

const TONE_CLASSES = {
  success: 'bg-emerald-600/10 text-emerald-700',
  warning: 'bg-amber-500/15 text-amber-700',
  muted: 'bg-muted text-muted-foreground',
};

export default async function DashboardOverviewPage() {
  const { supabase, user } = await requireUser('/dashboard');
  const profile = await getProfile(supabase, user.id);
  const subscription = await getLatestSubscription(supabase, user.id);
  const state = getSubscriptionState(subscription);
  const plan = subscription ? getPlan(subscription.plan_code) : null;

  const [{ count: publishedCount }, { data: latestPicks }] = await Promise.all([
    supabase
      .from('stock_recommendations')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    supabase
      .from('stock_recommendations')
      .select('id, symbol, company_name, buy_range, target_price, stop_loss, created_at')
      .eq('is_published', true)
      .order('created_at', { ascending: false })
      .limit(2),
  ]);

  const firstName =
    profile?.full_name?.split(' ')[0] || user.email?.split('@')[0] || 'there';

  const stats = [
    {
      label: 'Plan',
      value: state.isActive ? plan?.name || 'Active' : 'No active plan',
      hint: subscription ? `Since ${formatDate(subscription.created_at)}` : 'Pick a plan to unlock picks',
      icon: CreditCard,
    },
    {
      label: 'Status',
      value: state.label,
      hint: state.isActive
        ? subscription.cancel_at_period_end
          ? 'Access ends at period end'
          : 'Auto-renews on schedule'
        : 'Renew to keep access',
      icon: TrendingUp,
      tone: state.tone,
    },
    {
      label: state.isActive
        ? subscription?.current_period_end
          ? 'Days remaining'
          : 'Billing'
        : 'Access',
      value: state.isActive
        ? state.daysRemaining !== null
          ? `${state.daysRemaining} days`
          : 'Lifetime'
        : 'Locked',
      hint: subscription?.current_period_end
        ? `Ends ${formatDate(subscription.current_period_end)}`
        : '—',
      icon: Sparkles,
    },
    {
      label: 'Published picks',
      value: state.isActive ? String(publishedCount ?? 0) : '—',
      hint: state.isActive ? 'Available in Recommendations' : 'Subscribe to view',
      icon: LineChart,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Welcome back, {firstName}
        </h1>
        <p className="text-sm text-muted-foreground">
          {state.isActive
            ? 'Here is the state of your subscription and the latest research.'
            : 'Your account is ready — subscribe to unlock the research desk.'}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <stat.icon className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-xl font-semibold tracking-tight">
                {stat.tone ? (
                  <Badge className={TONE_CLASSES[stat.tone] || TONE_CLASSES.muted}>
                    {stat.value}
                  </Badge>
                ) : (
                  stat.value
                )}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{stat.hint}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {!state.isActive ? (
        <Card className="border-emerald-600/40 bg-emerald-600/5">
          <CardContent className="flex flex-col gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <p className="flex items-center gap-2 font-medium">
                <Lock className="size-4 text-emerald-700" />
                Recommended stocks are locked
              </p>
              <p className="text-sm text-muted-foreground">
                Subscribe to see buy range, target price, stop-loss and the full
                thesis behind every call.
              </p>
            </div>
            <SubscribeButton
              plan={getPlan('monthly')}
              isAuthenticated
              nextPath="/dashboard"
              className="shrink-0"
            >
              Unlock picks
            </SubscribeButton>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Latest recommendations</CardTitle>
            <Link
              href="/dashboard/recommendations"
              className="flex items-center gap-1 text-sm text-emerald-700 underline-offset-4 hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {!state.isActive ? (
              <div className="rounded-lg border border-dashed border-border p-6 text-center">
                <Lock className="mx-auto size-5 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">
                  An active subscription unlocks this section.
                </p>
                <div className="mt-4">
                  <Button render={<Link href="/pricing" />} nativeButton={false} variant="outline" size="sm">
                    View plans
                  </Button>
                </div>
              </div>
            ) : latestPicks && latestPicks.length > 0 ? (
              latestPicks.map((pick) => (
                <div
                  key={pick.id}
                  className="flex items-start justify-between gap-4 rounded-lg border border-border p-4"
                >
                  <div>
                    <p className="font-medium">{pick.symbol}</p>
                    <p className="text-sm text-muted-foreground">{pick.company_name}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Added {formatDate(pick.created_at)}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p className="text-muted-foreground">Buy</p>
                    <p className="font-medium">{pick.buy_range}</p>
                    <p className="mt-1 text-muted-foreground">Target</p>
                    <p className="font-medium text-emerald-700">
                      ₹{Number(pick.target_price).toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                No recommendations published yet — new ideas land before the
                opening bell.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Button
              render={<Link href="/dashboard/recommendations" />} nativeButton={false}
              variant="outline"
              className="w-full justify-start"
            >
              <LineChart className="size-4" />
              Open recommendations
            </Button>
            <Button
              render={<Link href="/dashboard/subscription" />} nativeButton={false}
              variant="outline"
              className="w-full justify-start"
            >
              <CreditCard className="size-4" />
              Manage subscription
            </Button>
            <Button
              render={<Link href="/pricing" />} nativeButton={false}
              variant="outline"
              className="w-full justify-start"
            >
              <TrendingUp className="size-4" />
              Compare plans
            </Button>
            <Button
              render={<Link href="/dashboard/settings" />} nativeButton={false}
              variant="outline"
              className="w-full justify-start"
            >
              <Sparkles className="size-4" />
              Account settings
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
