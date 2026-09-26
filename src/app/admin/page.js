import Link from 'next/link';
import { ArrowRight, BadgeCheck, IndianRupee, LineChart, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { requireAdmin } from '@/lib/auth';
import { getSubscriptionState, formatDate } from '@/lib/subscription';
import { getPlan, formatINR } from '@/lib/plans';

export const metadata = { title: 'Admin overview' };
export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin('/admin');

  const [
    { count: totalUsers },
    { count: totalPicks },
    { count: publishedPicks },
    { data: subscribers },
    { data: recentPicks },
  ] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('stock_recommendations').select('id', { count: 'exact', head: true }),
    supabase
      .from('stock_recommendations')
      .select('id', { count: 'exact', head: true })
      .eq('is_published', true),
    supabase.from('subscriptions').select('*'),
    supabase
      .from('stock_recommendations')
      .select('id, symbol, company_name, is_published, created_at, target_price')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  const activeSubscriptions = (subscribers || []).filter(
    (row) => getSubscriptionState(row).isActive
  );

  const activeByUser = new Map();
  for (const row of activeSubscriptions) {
    const existing = activeByUser.get(row.user_id);
    if (!existing || row.created_at > existing.created_at) {
      activeByUser.set(row.user_id, row);
    }
  }

  const monthlyRevenue = [...activeByUser.values()].reduce((sum, row) => {
    const plan = getPlan(row.plan_code);
    if (!plan) return sum;
    if (plan.type === 'one_time') return sum;
    return sum + (plan.interval === 'year' ? plan.price / 12 : plan.price);
  }, 0);

  const stats = [
    { label: 'Total users', value: String(totalUsers ?? 0), icon: Users },
    { label: 'Active subscribers', value: String(activeByUser.size), icon: Users },
    {
      label: 'Est. monthly revenue',
      value: formatINR(Math.round(monthlyRevenue)),
      icon: IndianRupee,
    },
    {
      label: 'Published picks',
      value: `${publishedPicks ?? 0} / ${totalPicks ?? 0}`,
      icon: LineChart,
    },
    {
      label: 'Churn watch',
      value: String(
        (subscribers || []).filter(
          (row) => row.cancel_at_period_end || row.status === 'cancelled'
        ).length
      ),
      icon: BadgeCheck,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Admin overview</h1>
          <p className="text-sm text-muted-foreground">
            Publishing activity and subscription health at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            render={<Link href="/admin/users" />}
            nativeButton={false}
          >
            Manage users
            <ArrowRight className="size-4" />
          </Button>
          <Button render={<Link href="/admin/recommendations" />} nativeButton={false}>
            Manage recommendations
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <stat.icon className="size-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Recent recommendations</CardTitle>
          <Link
            href="/admin/recommendations"
            className="flex items-center gap-1 text-sm text-emerald-700 underline-offset-4 hover:underline"
          >
            View all
            <ArrowRight className="size-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {!recentPicks || recentPicks.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center">
              <p className="text-sm text-muted-foreground">
                Nothing published yet — create your first recommendation.
              </p>
              <div className="mt-4">
                <Button render={<Link href="/admin/recommendations" />} nativeButton={false} variant="outline">
                  Go to recommendations
                </Button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Symbol</th>
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Target</th>
                    <th className="px-3 py-2 font-medium">Created</th>
                    <th className="px-3 py-2 font-medium">State</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPicks.map((pick) => (
                    <tr key={pick.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2.5 font-medium">{pick.symbol}</td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {pick.company_name}
                      </td>
                      <td className="px-3 py-2.5">
                        ₹{Number(pick.target_price).toLocaleString('en-IN')}
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {formatDate(pick.created_at)}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          variant="outline"
                          className={
                            pick.is_published
                              ? 'bg-emerald-600/10 text-emerald-700'
                              : 'bg-muted text-muted-foreground'
                          }
                        >
                          {pick.is_published ? 'Published' : 'Draft'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
