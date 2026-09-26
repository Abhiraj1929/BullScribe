import { requireAdmin } from '@/lib/auth';
import { CouponDialog } from '@/components/admin/coupon-dialog';
import { CouponsTable } from '@/components/admin/coupons-table';

export const metadata = { title: 'Coupons' };
export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  const { supabase } = await requireAdmin('/admin/coupons');

  const { data: coupons } = await supabase
    .from('coupons')
    .select('*')
    .order('created_at', { ascending: false });

  const rows = (coupons || []).map((row) => ({
    ...row,
    discount_value: Number(row.discount_value),
  }));

  const enabledCount = rows.filter((row) => row.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Coupons</h1>
          <p className="text-sm text-muted-foreground">
            Discount codes customers apply at checkout. Deleting a coupon marks
            it invalid — existing subscriptions keep their discount.
            <span className="ml-1 font-medium text-foreground">
              {enabledCount} enabled
            </span>
            .
          </p>
        </div>
        <CouponDialog />
      </div>

      <CouponsTable rows={rows} />
    </div>
  );
}
