import Link from 'next/link';
import { Check, Info, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SubscribeButton } from '@/components/checkout/subscribe-button';
import { createSupabaseServer } from '@/lib/supabase/server';
import { PLANS } from '@/lib/plans';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Pricing — AlphaPicks',
  description:
    'Monthly, annual and lifetime plans for AlphaPicks stock recommendations. Payments secured by Razorpay.',
};

const COMPARISON = [
  { label: 'Fresh stock ideas', monthly: '2 / week', annual: '4 / week', lifetime: '4 / week' },
  { label: 'Buy range, target & stop-loss', monthly: true, annual: true, lifetime: true },
  { label: 'Full thesis for every call', monthly: true, annual: true, lifetime: true },
  { label: 'Sector & macro deep-dives', monthly: false, annual: true, lifetime: true },
  { label: 'Portfolio review checklist', monthly: false, annual: true, lifetime: true },
  { label: 'IPO notes (early access)', monthly: false, annual: false, lifetime: true },
  { label: 'Priority email support', monthly: false, annual: true, lifetime: true },
  { label: 'Cancel anytime', monthly: true, annual: true, lifetime: null },
];

function Cell({ value }) {
  if (value === true) return <Check className="mx-auto size-4 text-emerald-600" />;
  if (value === false) return <span className="text-muted-foreground">—</span>;
  if (value === null) return <span className="text-muted-foreground">n/a</span>;
  return <span className="text-sm">{value}</span>;
}

export default async function PricingPage() {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAuthenticated = Boolean(user);

  return (
    <>
      <section className="border-b border-border bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto w-full max-w-3xl space-y-4 px-4 text-center sm:px-6">
          <Badge variant="outline">Pricing</Badge>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
            Pick the plan that fits your style
          </h1>
          <p className="text-lg text-muted-foreground">
            Every plan includes the full research format — buy range, target,
            stop-loss and the thesis. Payments are handled by Razorpay.
          </p>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-4 lg:grid-cols-3">
            {PLANS.map((plan) => (
              <Card
                key={plan.code}
                className={
                  plan.highlighted
                    ? 'relative border-emerald-600 shadow-xl lg:-translate-y-2'
                    : undefined
                }
              >
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-medium">{plan.name}</p>
                      <p className="text-sm text-muted-foreground">{plan.tagline}</p>
                    </div>
                    {plan.highlighted ? (
                      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                        Best value
                      </Badge>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-end gap-2">
                    <span className="text-4xl font-semibold tracking-tight">
                      {plan.priceLabel}
                    </span>
                    <span className="pb-1 text-sm text-muted-foreground">
                      {plan.periodLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {plan.type === 'subscription'
                      ? 'Auto-renews until you cancel'
                      : 'One payment, lifetime access'}
                  </p>

                  <ul className="mt-5 space-y-2.5 text-sm">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span className="text-muted-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-6">
                    <SubscribeButton
                      plan={plan}
                      isAuthenticated={isAuthenticated}
                      nextPath="/pricing"
                      variant={plan.highlighted ? 'default' : 'outline'}
                      className="w-full"
                    >
                      {isAuthenticated ? `Subscribe to ${plan.name}` : `Start with ${plan.name}`}
                    </SubscribeButton>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {!isAuthenticated ? (
            <p className="mt-6 text-center text-sm text-muted-foreground">
              Already a member?{' '}
              <Link href="/login?next=/pricing" className="font-medium text-foreground underline-offset-4 hover:underline">
                Sign in
              </Link>{' '}
              before subscribing.
            </p>
          ) : null}
        </div>
      </section>

      <section className="border-t border-border bg-muted/20 py-14 sm:py-16">
        <div className="mx-auto w-full max-w-5xl px-4 sm:px-6">
          <div className="space-y-2 text-center">
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Compare plans
            </h2>
            <p className="text-sm text-muted-foreground">
              Same research quality across every plan — the difference is volume
              and extras.
            </p>
          </div>

          <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="px-4 py-3 font-medium">Feature</th>
                  <th className="px-4 py-3 text-center font-medium">Monthly</th>
                  <th className="px-4 py-3 text-center font-medium">Annual</th>
                  <th className="px-4 py-3 text-center font-medium">Lifetime</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.label} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-muted-foreground">{row.label}</td>
                    <td className="px-4 py-3 text-center">
                      <Cell value={row.monthly} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Cell value={row.annual} />
                    </td>
                    <td className="px-4 py-3 text-center">
                      <Cell value={row.lifetime} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto grid w-full max-w-5xl gap-4 px-4 sm:px-6 md:grid-cols-3">
          <Card>
            <CardContent className="flex gap-3 p-5">
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium">Secure payments</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Razorpay handles UPI, cards and netbanking. We never see your
                  card details.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex gap-3 p-5">
              <Info className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium">Cancel in one click</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Cancel from your dashboard. Access continues until the end of
                  the paid period.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex gap-3 p-5">
              <Check className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-medium">Receipts & invoices</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Payment confirmations are emailed by Razorpay and stored in
                  your subscription page.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mx-auto mt-8 w-full max-w-5xl px-4 text-center sm:px-6">
          <Button render={<Link href="/signup" />} nativeButton={false} size="lg">
            Create your account
          </Button>
        </div>
      </section>
    </>
  );
}
