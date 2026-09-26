import { CalendarDays, Lock, ShieldAlert, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { requireUser, getProfile, getLatestSubscription } from '@/lib/auth';
import { getSubscriptionState, formatDate } from '@/lib/subscription';
import { getPlan } from '@/lib/plans';
import { SubscribeButton } from '@/components/checkout/subscribe-button';

export const metadata = { title: 'Recommendations' };
export const dynamic = 'force-dynamic';

function parseRange(range) {
  const numbers = String(range || '').match(/[\d,]+(?:\.\d+)?/g);
  if (!numbers || numbers.length === 0) return null;
  const values = numbers.map((value) => Number(value.replace(/,/g, '')));
  if (values.length === 1) return { low: values[0], high: values[0] };
  return { low: Math.min(...values.slice(0, 2)), high: Math.max(...values.slice(0, 2)) };
}

function riskReward(pick) {
  const range = parseRange(pick.buy_range);
  const target = Number(pick.target_price);
  const stop = pick.stop_loss ? Number(pick.stop_loss) : null;
  if (!range || !target || !stop) return null;

  const entry = (range.low + range.high) / 2;
  const reward = target - entry;
  const risk = entry - stop;
  if (reward <= 0 || risk <= 0) return null;
  return (reward / risk).toFixed(1);
}

export default async function RecommendationsPage() {
  const { supabase, user } = await requireUser('/dashboard/recommendations');
  const [subscription, profile] = await Promise.all([
    getLatestSubscription(supabase, user.id),
    getProfile(supabase, user.id),
  ]);
  const state = getSubscriptionState(subscription);
  const plan = subscription ? getPlan(subscription.plan_code) : null;
  const isAdmin = profile?.role === 'admin';

  if (!state.isActive && !isAdmin) {
    return (
      <div className="mx-auto max-w-2xl space-y-6 py-8">
        <Card className="border-emerald-600/40">
          <CardContent className="p-8 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-700">
              <Lock className="size-6" />
            </span>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight">
              This section is for subscribers
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Active members get every published idea with its buy range, target
              price, stop-loss and full reasoning.
            </p>
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <SubscribeButton
                plan={getPlan('monthly')}
                isAuthenticated
                nextPath="/dashboard/recommendations"
              >
                Subscribe — ₹1,000/month
              </SubscribeButton>
              <SubscribeButton
                plan={getPlan('annual')}
                isAuthenticated
                nextPath="/dashboard/recommendations"
                variant="outline"
              >
                Go annual — ₹10,000/year
              </SubscribeButton>
            </div>
            {subscription ? (
              <p className="mt-4 text-xs text-muted-foreground">
                Your last plan: {plan?.name || subscription.plan_code} ·{' '}
                {state.label}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    );
  }

  const { data: picks } = await supabase
    .from('stock_recommendations')
    .select('*')
    .eq('is_published', true)
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recommended stocks</h1>
          <p className="text-sm text-muted-foreground">
            {picks?.length ?? 0} published idea{(picks?.length ?? 0) === 1 ? '' : 's'} ·
            updated continuously
          </p>
        </div>
        <Badge className="bg-emerald-600/10 text-emerald-700">
          <ShieldAlert className="size-3" />
          Always respect the stop-loss
        </Badge>
      </div>

      {!picks || picks.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <TrendingUp className="mx-auto size-6 text-muted-foreground" />
            <p className="mt-3 font-medium">No picks published yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              New ideas are published before the opening bell — check back soon.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {picks.map((pick) => {
            const rr = riskReward(pick);
            return (
              <Card key={pick.id}>
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold tracking-tight">
                          {pick.symbol}
                        </h2>
                        <Badge variant="outline">BUY</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{pick.company_name}</p>
                    </div>
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CalendarDays className="size-3.5" />
                      {formatDate(pick.created_at)}
                    </p>
                  </div>

                  <dl className="mt-4 grid grid-cols-3 gap-3">
                    <div className="rounded-lg bg-muted/60 p-3">
                      <dt className="text-xs text-muted-foreground">Buy range</dt>
                      <dd className="mt-1 text-sm font-medium">{pick.buy_range}</dd>
                    </div>
                    <div className="rounded-lg bg-emerald-600/10 p-3">
                      <dt className="text-xs text-emerald-700">Target price</dt>
                      <dd className="mt-1 text-sm font-medium text-emerald-700">
                        ₹{Number(pick.target_price).toLocaleString('en-IN')}
                      </dd>
                    </div>
                    <div className="rounded-lg bg-red-500/10 p-3">
                      <dt className="text-xs text-red-600">Stop-loss</dt>
                      <dd className="mt-1 text-sm font-medium text-red-600">
                        {pick.stop_loss
                          ? `₹${Number(pick.stop_loss).toLocaleString('en-IN')}`
                          : '—'}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      Rationale
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                      {pick.rationale}
                    </p>
                  </div>

                  {rr ? (
                    <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                      Risk : reward ≈ <span className="font-medium">1 : {rr}</span>{' '}
                      from the midpoint of the buy range
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
