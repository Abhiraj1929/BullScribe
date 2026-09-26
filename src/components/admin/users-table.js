'use client';

import { useState } from 'react';
import { History } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatDate, formatDateTime } from '@/lib/subscription';

const TONES = {
  success: 'bg-emerald-600/10 text-emerald-700',
  warning: 'bg-amber-500/10 text-amber-700',
  muted: 'bg-muted text-muted-foreground',
};

function initials(name, email) {
  const source = (name || email || '?').trim();
  const parts = source.split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('') || '?';
}

export function UsersTable({ rows }) {
  const [historyRow, setHistoryRow] = useState(null);

  return (
    <>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full min-w-[56rem] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-4 py-3 font-medium">User</th>
              <th className="px-4 py-3 font-medium">Joined</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Subscription</th>
              <th className="px-4 py-3 font-medium">Renews / expires</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {initials(row.full_name, row.email)}
                    </span>
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 font-medium">
                        <span className="truncate">{row.full_name || row.email}</span>
                        {row.is_self ? (
                          <Badge variant="outline" className="shrink-0">
                            You
                          </Badge>
                        ) : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{row.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDate(row.created_at)}
                </td>
                <td className="px-4 py-3">
                  <Badge
                    variant="outline"
                    className={
                      row.role === 'admin'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-muted text-muted-foreground'
                    }
                  >
                    {row.role === 'admin' ? 'Admin' : 'User'}
                  </Badge>
                </td>
                <td className="px-4 py-3">
                  {row.subscription ? (
                    <div className="space-y-1">
                      <Badge
                        variant="outline"
                        className={TONES[row.subscription.tone] ?? TONES.muted}
                      >
                        {row.subscription.label}
                      </Badge>
                      <p className="text-xs text-muted-foreground">
                        {row.subscription.plan_name}
                        {row.subscription.cancel_at_period_end ? ' · cancels soon' : ''}
                      </p>
                    </div>
                  ) : (
                    <Badge variant="outline" className={TONES.muted}>
                      No subscription
                    </Badge>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {row.subscription?.ends_at
                    ? formatDate(row.subscription.ends_at)
                    : row.subscription?.plan_name === 'Lifetime'
                      ? 'Lifetime'
                      : '—'}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end">
                    <Button variant="ghost" size="sm" onClick={() => setHistoryRow(row)}>
                      <History className="size-4" />
                      Billing history
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Dialog
        open={Boolean(historyRow)}
        onOpenChange={(open) => {
          if (!open) setHistoryRow(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Billing history</DialogTitle>
            <DialogDescription>
              {historyRow ? historyRow.email : ''} — every subscription and
              one-time payment recorded for this account.
            </DialogDescription>
          </DialogHeader>

          {historyRow && historyRow.history.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              No payments recorded yet.
            </p>
          ) : null}

          {historyRow && historyRow.history.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full min-w-[36rem] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">Plan</th>
                    <th className="px-3 py-2 font-medium">Status</th>
                    <th className="px-3 py-2 font-medium">Coupon</th>
                    <th className="px-3 py-2 font-medium">Period</th>
                    <th className="px-3 py-2 font-medium">Started</th>
                    <th className="px-3 py-2 font-medium">Payment id</th>
                  </tr>
                </thead>
                <tbody>
                  {historyRow.history.map((entry) => (
                    <tr key={entry.id} className="border-b border-border last:border-0">
                      <td className="px-3 py-2.5 font-medium">{entry.plan_name}</td>
                      <td className="px-3 py-2.5">
                        <Badge variant="outline" className={TONES[entry.tone] ?? TONES.muted}>
                          {entry.label}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        {entry.coupon_code ? (
                          <span className="font-medium text-emerald-700">
                            {entry.coupon_code}
                            {entry.discount_amount
                              ? ` −₹${Number(entry.discount_amount).toLocaleString('en-IN')}`
                              : ''}
                            {entry.first_cycle_discount
                              ? entry.first_cycle_refunded
                                ? ' (refunded)'
                                : ' (refund due)'
                              : ''}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {formatDate(entry.current_period_start)} –{' '}
                        {formatDate(entry.current_period_end)}
                      </td>
                      <td className="px-3 py-2.5 text-muted-foreground">
                        {formatDateTime(entry.created_at)}
                      </td>
                      <td className="max-w-[10rem] truncate px-3 py-2.5 font-mono text-xs text-muted-foreground">
                        {entry.payment_id || entry.subscription_id || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
