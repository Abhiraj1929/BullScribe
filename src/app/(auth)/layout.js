import Link from 'next/link';
import { BarChart3, ShieldCheck, Sparkles } from 'lucide-react';

export const metadata = {
  title: 'Sign in — AlphaPicks',
  description: 'Sign in or create your AlphaPicks account.',
};

const HIGHLIGHTS = [
  {
    icon: Sparkles,
    title: 'Research-backed calls',
    text: 'Every recommendation ships with a buy range, target, stop-loss and the full thesis.',
  },
  {
    icon: BarChart3,
    title: 'Tested track record',
    text: 'Transparent, timestamped performance — no deleted calls, no hindsight.',
  },
  {
    icon: ShieldCheck,
    title: 'Cancel anytime',
    text: 'Manage your subscription from your dashboard in two clicks.',
  },
];

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-svh w-full lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-zinc-950 p-10 text-white lg:flex lg:flex-col">
        <div
          aria-hidden
          className="absolute -top-32 -left-24 size-96 rounded-full bg-emerald-500/20 blur-3xl"
        />
        <div
          aria-hidden
          className="absolute -right-24 bottom-0 size-96 rounded-full bg-emerald-700/20 blur-3xl"
        />

        <Link href="/" className="relative flex items-center gap-2 text-lg font-semibold">
          <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950">
            <BarChart3 className="size-4" />
          </span>
          AlphaPicks
        </Link>

        <div className="relative mt-auto space-y-8">
          <h1 className="max-w-md text-3xl font-semibold leading-tight tracking-tight">
            Institutional-grade stock ideas, delivered to your dashboard.
          </h1>
          <ul className="space-y-5">
            {HIGHLIGHTS.map((item) => (
              <li key={item.title} className="flex gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/5">
                  <item.icon className="size-4 text-emerald-400" />
                </span>
                <div>
                  <p className="font-medium">{item.title}</p>
                  <p className="text-sm text-zinc-400">{item.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative mt-10 text-xs text-zinc-500">
          Investments in securities are subject to market risks. Read all related
          documents carefully before investing.
        </p>
      </div>

      <div className="flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:px-10">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold lg:hidden">
            <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-500 text-zinc-950">
              <BarChart3 className="size-4" />
            </span>
            AlphaPicks
          </Link>
          <Link
            href="/"
            className="ml-auto text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            ← Back to site
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 pb-16 lg:px-10">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </div>
    </div>
  );
}
