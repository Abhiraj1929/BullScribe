'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, RotateCcw, Ticket, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { setCouponActiveAction } from '@/app/admin/coupons/actions';
import { couponLabel, couponScopeLabel } from '@/lib/coupons';
import { formatDate } from '@/lib/subscription';

function statusOf(coupon) {
  if (!coupon.is_active) return { label: 'Invalid', className: 'bg-muted text-muted-foreground' };
  if (coupon.expires_at && new Date(coupon.expires_at).getTime() <= Date.now()) {
    return { label: 'Expired', className: 'bg-amber-500/10 text-amber-700' };
  }
  return { label: 'Active', className: 'bg-emerald-600/10 text-emerald-700' };
}

export function CouponsTable({ rows }) {
  const [busyId, setBusyId] = useState(null);

  async function setActive(row, isActive) {
    setBusyId(row.id);
    try {
      const result = await setCouponActiveAction(row.id, isActive);
      if (result?.error) throw new Error(result.error);
      toast.success(
        isActive ? `${result.code} restored — valid again.` : `${result.code} marked invalid.`
      );
    } catch (error) {
      toast.error(error.message || 'Could not update the coupon.');
    } finally {
      setBusyId(null);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No coupons yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create a discount code and customers can apply it at checkout.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[46rem] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="px-4 py-3 font-medium">Code</th>
            <th className="px-4 py-3 font-medium">Discount</th>
            <th className="px-4 py-3 font-medium">Expires</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const status = statusOf(row);
            return (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <span className="flex items-center gap-2 font-medium">
                    <Ticket className="size-4 text-emerald-700" />
                    {row.code}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="font-medium text-emerald-700">
                    {couponLabel(row)}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {couponScopeLabel(row)}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.expires_at ? formatDate(row.expires_at) : 'Never'}
                </td>
                <td className="px-4 py-3">
                  <Badge variant="outline" className={status.className}>
                    {status.label}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1">
                    {row.is_active ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${row.code}`}
                        title="Delete (marks the coupon invalid)"
                        disabled={busyId === row.id}
                        onClick={() => setActive(row, false)}
                      >
                        {busyId === row.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <Trash2 className="size-4 text-destructive" />
                        )}
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === row.id}
                        onClick={() => setActive(row, true)}
                      >
                        {busyId === row.id ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <RotateCcw className="size-4" />
                        )}
                        Restore
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
