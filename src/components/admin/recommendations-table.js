'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { RecommendationDialog } from '@/components/admin/recommendation-dialog';
import {
  deleteRecommendationAction,
  togglePublishAction,
} from '@/app/admin/recommendations/actions';
import { formatDate } from '@/lib/subscription';

export function RecommendationsTable({ items }) {
  const [busyId, setBusyId] = useState(null);

  async function handleToggle(item, nextValue) {
    setBusyId(item.id);
    try {
      const result = await togglePublishAction(item.id, nextValue);
      if (result?.error) throw new Error(result.error);
      toast.success(nextValue ? `${item.symbol} published` : `${item.symbol} unpublished`);
    } catch (error) {
      toast.error(error.message || 'Could not update the state.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item) {
    setBusyId(item.id);
    try {
      const result = await deleteRecommendationAction(item.id);
      if (result?.error) throw new Error(result.error);
      toast.success(`${item.symbol} deleted`);
    } catch (error) {
      toast.error(error.message || 'Could not delete the recommendation.');
    } finally {
      setBusyId(null);
    }
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-12 text-center">
        <p className="font-medium">No recommendations yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Create your first idea — subscribers see it the moment you publish.
        </p>
        <div className="mt-5">
          <RecommendationDialog mode="create" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full min-w-[52rem] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="px-4 py-3 font-medium">Symbol</th>
            <th className="px-4 py-3 font-medium">Levels</th>
            <th className="px-4 py-3 font-medium">Target / SL</th>
            <th className="px-4 py-3 font-medium">Created</th>
            <th className="px-4 py-3 font-medium">Published</th>
            <th className="px-4 py-3 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3">
                <p className="font-medium">{item.symbol}</p>
                <p className="max-w-[12rem] truncate text-xs text-muted-foreground">
                  {item.company_name}
                </p>
              </td>
              <td className="px-4 py-3 text-muted-foreground">{item.buy_range}</td>
              <td className="px-4 py-3">
                <span className="font-medium text-emerald-700">
                  ₹{Number(item.target_price).toLocaleString('en-IN')}
                </span>
                <span className="text-muted-foreground">
                  {' / '}
                  {item.stop_loss
                    ? `₹${Number(item.stop_loss).toLocaleString('en-IN')}`
                    : '—'}
                </span>
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDate(item.created_at)}
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={Boolean(item.is_published)}
                    disabled={busyId === item.id}
                    onCheckedChange={(checked) => handleToggle(item, checked)}
                    aria-label={`Publish ${item.symbol}`}
                  />
                  <Badge
                    variant="outline"
                    className={
                      item.is_published
                        ? 'bg-emerald-600/10 text-emerald-700'
                        : 'bg-muted text-muted-foreground'
                    }
                  >
                    {item.is_published ? 'Live' : 'Draft'}
                  </Badge>
                </div>
              </td>
              <td className="px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <RecommendationDialog mode="edit" recommendation={item} />

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${item.symbol}`}
                          disabled={busyId === item.id}
                        />
                      }
                    >
                      {busyId === item.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4 text-destructive" />
                      )}
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {item.symbol}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This removes the recommendation permanently for every
                          subscriber. This cannot be undone.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel variant="outline">Keep it</AlertDialogCancel>
                        <AlertDialogCancel
                          variant="destructive"
                          onClick={() => handleDelete(item)}
                        >
                          Delete
                        </AlertDialogCancel>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
