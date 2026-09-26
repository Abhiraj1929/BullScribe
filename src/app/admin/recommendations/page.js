import { requireAdmin } from '@/lib/auth';
import { RecommendationDialog } from '@/components/admin/recommendation-dialog';
import { RecommendationsTable } from '@/components/admin/recommendations-table';

export const metadata = { title: 'Manage recommendations' };
export const dynamic = 'force-dynamic';

export default async function AdminRecommendationsPage() {
  const { supabase } = await requireAdmin('/admin/recommendations');

  const { data: items } = await supabase
    .from('stock_recommendations')
    .select('*')
    .order('created_at', { ascending: false });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Recommendations</h1>
          <p className="text-sm text-muted-foreground">
            Create, edit and publish stock ideas. Drafts stay hidden from
            subscribers until you publish them.
          </p>
        </div>
        <RecommendationDialog mode="create" />
      </div>

      <RecommendationsTable items={items || []} />
    </div>
  );
}
