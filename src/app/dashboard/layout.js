import Link from 'next/link';
import { BarChart3 } from 'lucide-react';
import { requireUser, ensureProfile, getLatestSubscription } from '@/lib/auth';
import { getSubscriptionState } from '@/lib/subscription';
import { getPlan } from '@/lib/plans';
import { Badge } from '@/components/ui/badge';
import { DashboardSidebar, DashboardMobileNav } from '@/components/dashboard/dashboard-nav';
import { UserMenu } from '@/components/dashboard/user-menu';

export const dynamic = 'force-dynamic';

const TONE_CLASSES = {
  success: 'bg-emerald-600/10 text-emerald-700',
  warning: 'bg-amber-500/15 text-amber-700',
  muted: 'bg-muted text-muted-foreground',
};

export default async function DashboardLayout({ children }) {
  const { supabase, user } = await requireUser('/dashboard');
  const profile = await ensureProfile(supabase, user);
  const subscription = await getLatestSubscription(supabase, user.id);
  const state = getSubscriptionState(subscription);
  const plan = subscription ? getPlan(subscription.plan_code) : null;

  const menuUser = {
    email: user.email || '',
    name: profile?.full_name || user.user_metadata?.full_name || '',
    isAdmin: profile?.role === 'admin',
  };

  return (
    <div className="flex min-h-svh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-4">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold tracking-tight">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
                <BarChart3 className="size-4" />
              </span>
              <span className="hidden sm:inline">Bullscribe</span>
            </Link>

            <Badge className={TONE_CLASSES[state.tone] || TONE_CLASSES.muted}>
              {state.isActive ? plan?.name || 'Active' : state.label}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            {!state.isActive ? (
              <Link
                href="/pricing"
                className="hidden text-sm font-medium text-emerald-700 underline-offset-4 hover:underline sm:inline"
              >
                {subscription ? 'Renew plan' : 'Subscribe'}
              </Link>
            ) : (
              <span className="hidden text-sm text-muted-foreground sm:inline">
                {state.daysRemaining !== null
                  ? `${state.daysRemaining} days left`
                  : 'Lifetime access'}
              </span>
            )}
            <UserMenu user={menuUser} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col lg:flex-row">
        <DashboardMobileNav isAdmin={menuUser.isAdmin} />
        <DashboardSidebar isAdmin={menuUser.isAdmin} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
