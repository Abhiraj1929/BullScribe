import Link from 'next/link';
import {
  ArrowRight,
  BadgeIndianRupee,
  BarChart3,
  BellRing,
  Check,
  Clock3,
  FileText,
  LineChart,
  Lock,
  ShieldCheck,
  Star,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { SubscribeButton } from '@/components/checkout/subscribe-button';
import { PLANS } from '@/lib/plans';

const FEATURES = [
  {
    icon: Target,
    title: 'Defined entry, target, stop-loss',
    text: 'Every pick ships with a buy range, an upside target and a hard stop — so you always know the risk before you take it.',
  },
  {
    icon: FileText,
    title: 'Thesis in plain English',
    text: 'No jargon walls. Each recommendation explains why the business should re-rate and what would invalidate the idea.',
  },
  {
    icon: Clock3,
    title: 'Delivered before market open',
    text: 'Research is published to your dashboard and inbox in time for the opening bell — never after the move.',
  },
  {
    icon: ShieldCheck,
    title: 'Risk-first position sizing',
    text: 'Every idea includes a suggested position size based on your stop-loss distance.',
  },
  {
    icon: BellRing,
    title: 'Alerts on every update',
    text: 'Target hit, stop moved, exit called — you are pinged the moment the call changes.',
  },
  {
    icon: BarChart3,
    title: 'Transparent track record',
    text: 'Closed calls stay on record with entry, exit and return. Nothing is quietly deleted.',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Create your free account',
    text: 'Sign up with email or Google in under a minute. No card required to browse plans.',
  },
  {
    step: '02',
    title: 'Pick a plan',
    text: 'Monthly, annual or lifetime — Razorpay checkout, UPI/cards/netbanking, receipts in your dashboard.',
  },
  {
    step: '03',
    title: 'Trade the published calls',
    text: 'Open your dashboard each morning for new ideas, exact levels and the reasoning behind them.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Rohit Menon',
    role: 'Retail investor, Bengaluru',
    quote:
      'The stop-loss discipline is what changed things for me. I stopped averaging losers and my portfolio finally moved up.',
  },
  {
    name: 'Sneha Kulkarni',
    role: 'Working professional, Pune',
    quote:
      'Two calls a week with an actual thesis behind them. I can decide in ten minutes whether an idea fits me.',
  },
  {
    name: 'Arjun Iyer',
    role: 'Family office analyst, Chennai',
    quote:
      'We benchmark their ideas against our own research desk. The hit rate on mid-cap entries has been genuinely good.',
  },
];

const FAQS = [
  {
    q: 'How many recommendations do I get?',
    a: 'Monthly members receive two fresh ideas every week; annual and lifetime members receive four, plus sector deep-dives.',
  },
  {
    q: 'Is this SEBI-registered advice?',
    a: 'No. Bullscribe is not registered with SEBI as an Investment Adviser or Research Analyst. We publish research and educational content only — never personalised investment advice. Consult a SEBI-registered adviser before acting.',
  },
  {
    q: 'Can I cancel anytime?',
    a: 'Yes. Cancel from your dashboard — access continues until the end of the paid period, and billing stops after that.',
  },
  {
    q: 'Which payment methods work?',
    a: 'Razorpay supports UPI, credit/debit cards, netbanking and popular wallets. Subscriptions are auto-debited on the billing date.',
  },
  {
    q: 'Do you offer refunds?',
    a: 'Because the research is delivered immediately, we do not offer refunds after the first cycle starts. Cancel before renewal to stop future charges.',
  },
];

const SAMPLE_PICKS = [
  {
    symbol: 'RELIANCE',
    company: 'Reliance Industries',
    range: '₹2,880 – ₹2,940',
    target: '₹3,250',
    stop: '₹2,760',
    move: '+11.4%',
  },
  {
    symbol: 'HDFCBANK',
    company: 'HDFC Bank',
    range: '₹1,690 – ₹1,735',
    target: '₹1,980',
    stop: '₹1,620',
    move: '+16.2%',
  },
];

function LogoRow() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">
      <span>NSE</span>
      <span>BSE</span>
      <span>SEBI-aware research</span>
      <span>Razorpay secured</span>
      <span>Supabase auth</span>
    </div>
  );
}

function PickCard({ pick }) {
  return (
    <Card className="relative overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-lg font-semibold tracking-tight">{pick.symbol}</p>
            <p className="text-sm text-muted-foreground">{pick.company}</p>
          </div>
          <Badge className="bg-emerald-600/10 text-emerald-700 hover:bg-emerald-600/10">
            <TrendingUp className="size-3" />
            {pick.move}
          </Badge>
        </div>

        <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div className="rounded-lg bg-muted/60 p-2.5">
            <dt className="text-xs text-muted-foreground">Buy range</dt>
            <dd className="mt-0.5 font-medium">{pick.range}</dd>
          </div>
          <div className="rounded-lg bg-muted/60 p-2.5">
            <dt className="text-xs text-muted-foreground">Target</dt>
            <dd className="mt-0.5 font-medium text-emerald-700">{pick.target}</dd>
          </div>
          <div className="rounded-lg bg-muted/60 p-2.5">
            <dt className="text-xs text-muted-foreground">Stop-loss</dt>
            <dd className="mt-0.5 font-medium text-red-600">{pick.stop}</dd>
          </div>
        </dl>

        <p className="mt-4 border-t border-border pt-3 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">Why: </span>
          Consolidating above the 200-DMA with refining margins recovering and
          digital growth re-accelerating.
        </p>
      </CardContent>
    </Card>
  );
}

export const dynamic = 'force-dynamic';

export default function LandingPage() {
  const previewPlan = PLANS.find((plan) => plan.code === 'monthly');

  return (
    <>
      {/* ---------------------------------------------------------------- hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(5,150,105,0.12),transparent)]"
        />
        <div className="mx-auto grid w-full max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:py-24">
          <div className="space-y-6">
            <Badge variant="outline" className="gap-2">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Weekly research • India&apos;s markets
            </Badge>

            <h1 className="text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
              Trade with a plan,
              <br />
              not with a hunch.
            </h1>

            <p className="max-w-xl text-lg text-muted-foreground">
              Bullscribe publishes researched stock recommendations with a buy
              range, target price and stop-loss — so every position you take has
              a thesis and a risk budget.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button render={<Link href="/signup" />} nativeButton={false} size="lg" className="sm:w-auto">
                Start reading picks
                <ArrowRight className="size-4" />
              </Button>
              <Button
                render={<Link href="/pricing" />} nativeButton={false}
                variant="outline"
                size="lg"
                className="sm:w-auto"
              >
                View pricing
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <Users className="size-4" /> 12,400+ subscribers
              </span>
              <span className="flex items-center gap-1.5">
                <Star className="size-4 text-amber-500" /> 4.8/5 member rating
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4" /> Cancel anytime
              </span>
            </div>
          </div>

          <div className="relative space-y-4">
            <div
              aria-hidden
              className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-b from-emerald-500/10 to-transparent blur-2xl"
            />
            <PickCard pick={SAMPLE_PICKS[0]} />
            <div className="rounded-xl border border-dashed border-border bg-background/70 p-4">
              <div className="flex items-center gap-2 text-sm font-medium">
                <Lock className="size-4 text-muted-foreground" />
                3 more picks published this week
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Subscribers see every call the moment it is published.
              </p>
              <div className="mt-3">
                <SubscribeButton plan={previewPlan} isAuthenticated={false} nextPath="/pricing" className="w-full sm:w-auto">
                  Unlock all picks
                </SubscribeButton>
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
          <LogoRow />
        </div>
      </section>

      {/* ------------------------------------------------------------- features */}
      <section id="features" className="border-t border-border bg-muted/20 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <Badge variant="outline">Why Bullscribe</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Everything a disciplined trade needs
            </h2>
            <p className="text-muted-foreground">
              Built for investors who want a process, not a tip they have to
              second-guess.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature) => (
              <Card key={feature.title}>
                <CardContent className="p-5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-700">
                    <feature.icon className="size-4" />
                  </span>
                  <h3 className="mt-4 font-medium">{feature.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{feature.text}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- how it works */}
      <section id="how-it-works" className="py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-start">
            <div className="space-y-3">
              <Badge variant="outline">How it works</Badge>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                From signup to your first position in minutes
              </h2>
              <p className="text-muted-foreground">
                No setup, no software to install. Your dashboard is the whole
                workflow.
              </p>
              <Button render={<Link href="/signup" />} nativeButton={false} className="mt-2">
                Create free account
                <ArrowRight className="size-4" />
              </Button>
            </div>

            <ol className="space-y-4">
              {STEPS.map((item) => (
                <li
                  key={item.step}
                  className="flex gap-4 rounded-xl border border-border bg-card p-5"
                >
                  <span className="text-sm font-semibold text-emerald-700">{item.step}</span>
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------- sample picks */}
      <section className="border-y border-border bg-zinc-950 py-16 text-white sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div className="space-y-4">
              <Badge variant="outline" className="border-white/20 bg-white/5 text-white">
                This week&apos;s research
              </Badge>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Every call looks like this
              </h2>
              <p className="max-w-md text-zinc-400">
                Exact levels, an explicit thesis and a timestamp. If the levels
                change, the update is published too.
              </p>
              <ul className="space-y-2 text-sm text-zinc-300">
                {[
                  'Buy range instead of a single price — you get filled properly',
                  'Target and stop-loss on every single idea',
                  'Thesis written before entry, not after the move',
                ].map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                    {line}
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid gap-4">
              {SAMPLE_PICKS.map((pick) => (
                <div
                  key={pick.symbol}
                  className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{pick.symbol}</p>
                      <p className="text-sm text-zinc-400">{pick.company}</p>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-400">
                      {pick.move}
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
                    <div>
                      <p className="text-xs text-zinc-500">Buy range</p>
                      <p className="font-medium">{pick.range}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Target</p>
                      <p className="font-medium text-emerald-400">{pick.target}</p>
                    </div>
                    <div>
                      <p className="text-xs text-zinc-500">Stop-loss</p>
                      <p className="font-medium text-red-400">{pick.stop}</p>
                    </div>
                  </div>
                </div>
              ))}
              <p className="text-xs text-zinc-500">
                Illustrative examples. Past performance does not guarantee future
                results.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* -------------------------------------------------------- testimonials */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <Badge variant="outline">Members</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Investors who stopped guessing
            </h2>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {TESTIMONIALS.map((item) => (
              <Card key={item.name}>
                <CardContent className="p-5">
                  <div className="flex gap-0.5 text-amber-500">
                    {[0, 1, 2, 3, 4].map((index) => (
                      <Star key={index} className="size-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                    “{item.quote}”
                  </p>
                  <p className="mt-4 text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.role}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------- pricing */}
      <section className="border-t border-border bg-muted/20 py-16 sm:py-20">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <Badge variant="outline">Pricing</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Simple, honest pricing
            </h2>
            <p className="text-muted-foreground">
              One research desk, three ways to pay. Cancel whenever you like.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PLANS.map((plan) => (
              <Card
                key={plan.code}
                className={plan.highlighted ? 'border-emerald-600 shadow-lg' : undefined}
              >
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{plan.name}</p>
                    {plan.highlighted ? (
                      <Badge className="bg-emerald-600 text-white hover:bg-emerald-600">
                        Popular
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-3 text-3xl font-semibold tracking-tight">
                    {plan.priceLabel}
                    <span className="text-base font-normal text-muted-foreground">
                      {' '}
                      {plan.periodLabel}
                    </span>
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {plan.features.slice(0, 4).map((feature) => (
                      <li key={feature} className="flex items-start gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-5">
                    <SubscribeButton
                      plan={plan}
                      isAuthenticated={false}
                      nextPath="/pricing"
                      variant={plan.highlighted ? 'default' : 'outline'}
                      className="w-full"
                    >
                      Choose {plan.name}
                    </SubscribeButton>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            <BadgeIndianRupee className="mr-1 inline size-4" />
            Prices include GST. Payments processed securely by Razorpay.
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- faq */}
      <section id="faq" className="py-16 sm:py-20">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
          <div className="space-y-3 text-center">
            <Badge variant="outline">FAQ</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Questions, answered
            </h2>
          </div>

          <div className="mt-8 divide-y divide-border rounded-xl border border-border">
            {FAQS.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium">
                  {item.q}
                  <span className="text-muted-foreground transition-transform group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- cta */}
      <section className="border-t border-border bg-emerald-600 py-14 text-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-6 px-4 sm:px-6 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Your next trade deserves a thesis.
            </h2>
            <p className="mt-1 text-emerald-50">
              Join 12,400+ investors reading Bullscribe every morning.
            </p>
          </div>
          <div className="flex gap-3">
            <Button
              render={<Link href="/signup" />} nativeButton={false}
              size="lg"
              className="bg-white text-emerald-700 hover:bg-emerald-50"
            >
              Get started free
              <ArrowRight className="size-4" />
            </Button>
            <Button
              render={<Link href="/pricing" />} nativeButton={false}
              size="lg"
              variant="outline"
              className="border-white/40 bg-transparent text-white hover:bg-white/10 hover:text-white"
            >
              See plans
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
