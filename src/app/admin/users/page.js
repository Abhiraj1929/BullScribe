import { requireAdmin } from '@/lib/auth';
import { getSubscriptionState } from '@/lib/subscription';
import { getPlan } from '@/lib/plans';
import { UsersTable } from '@/components/admin/users-table';

export const metadata = { title: 'Users & subscriptions' };
export const dynamic = 'force-dynamic';

export default async function AdminUsersPage() {
  const { supabase, profile } = await requireAdmin('/admin/users');

  const [{ data: profiles }, { data: subscriptions }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, user_id, email, full_name, role, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('subscriptions')
      .select('*')
      .order('created_at', { ascending: false }),
  ]);

  const byUser = new Map();
  for (const row of subscriptions || []) {
    const list = byUser.get(row.user_id) ?? [];
    list.push(row);
    byUser.set(row.user_id, list);
  }

  const rows = (profiles || []).map((p) => {
    const history = byUser.get(p.user_id) ?? [];
    const latest = history[0] ?? null;
    const state = getSubscriptionState(latest);
    const plan = latest ? getPlan(latest.plan_code) : null;

    return {
      id: p.id,
      user_id: p.user_id,
      email: p.email,
      full_name: p.full_name,
      role: p.role,
      created_at: p.created_at,
      is_self: p.user_id === profile.user_id,
      subscription: latest
        ? {
            plan_name: plan?.name ?? latest.plan_code,
            label: state.label,
            tone: state.tone,
            isActive: state.isActive,
            ends_at: latest.current_period_end,
            cancel_at_period_end: Boolean(latest.cancel_at_period_end),
          }
        : null,
      history: history.map((row) => {
        const s = getSubscriptionState(row);
        const pl = getPlan(row.plan_code);
        return {
          id: row.id,
          plan_name: pl?.name ?? row.plan_code,
          status: row.status,
          label: s.label,
          tone: s.tone,
          isActive: s.isActive,
          created_at: row.created_at,
          current_period_start: row.current_period_start,
          current_period_end: row.current_period_end,
          payment_id: row.razorpay_payment_id,
          subscription_id: row.razorpay_subscription_id,
          coupon_code: row.coupon_code ?? null,
          discount_amount: row.discount_amount ?? null,
          first_cycle_discount: Boolean(row.first_cycle_discount),
          first_cycle_refunded: Boolean(row.first_cycle_refunded),
        };
      }),
    };
  });

  const activeSubscribers = rows.filter((row) => row.subscription?.isActive).length;
  const admins = rows.filter((row) => row.role === 'admin').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Users</h1>
          <p className="text-sm text-muted-foreground">
            Everyone who signed up, their plan and subscription state. This
            platform is single-admin: the owner account is the only admin, and
            roles can only change through the database.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          <span className="rounded-lg border border-border bg-card px-3 py-1.5">
            <span className="font-medium">{rows.length}</span>{' '}
            <span className="text-muted-foreground">users</span>
          </span>
          <span className="rounded-lg border border-border bg-card px-3 py-1.5">
            <span className="font-medium">{activeSubscribers}</span>{' '}
            <span className="text-muted-foreground">active subscribers</span>
          </span>
          <span className="rounded-lg border border-border bg-card px-3 py-1.5">
            <span className="font-medium">{admins}</span>{' '}
            <span className="text-muted-foreground">admins</span>
          </span>
        </div>
      </div>

      <UsersTable rows={rows} />
    </div>
  );
}
