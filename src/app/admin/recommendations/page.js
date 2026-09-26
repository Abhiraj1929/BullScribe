import { requireAdmin } from '@/lib/auth';
import { getSubscriptionState } from '@/lib/subscription';
import { RecommendationDialog } from '@/components/admin/recommendation-dialog';
import { RecommendationsTable } from '@/components/admin/recommendations-table';

export const metadata = { title: 'Manage recommendations' };
export const dynamic = 'force-dynamic';

export default async function AdminRecommendationsPage() {
  const { supabase } = await requireAdmin('/admin/recommendations');

  const [{ data: items }, { data: subscriptions }] = await Promise.all([
    supabase
      .from('stock_recommendations')
      .select('*')
      .order('created_at', { ascending: false }),
    supabase
      .from('subscriptions')
      .select('user_id, status, current_period_end, cancel_at_period_end')
      .order('created_at', { ascending: false }),
  ]);

  const activeSubscribers = new Set(
    (subscriptions || [])
      .filter((row) => getSubscriptionState(row).isActive)
      .map((row) => row.user_id)
  ).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recommendations</h1>
          <p className="text-sm text-muted-foreground">
            Create, edit and publish stock ideas. Drafts stay hidden from
            subscribers until you publish them — published picks are visible to{' '}
            <span className="font-medium text-foreground">
              {activeSubscribers} active subscriber{activeSubscribers === 1 ? '' : 's'}
            </span>
            .
          </p>
        </div>
        <RecommendationDialog mode="create" />
      </div>

      <RecommendationsTable items={items || []} />
    </div>
  );
}
