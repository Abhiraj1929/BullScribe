'use client';

import { useActionState, useEffect } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

const initialState = { error: null, success: null };

function Field({ htmlFor, label, hint, children }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function RecommendationForm({ action, recommendation = null, onDone }) {
  const [state, formAction, pending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) {
      toast.success(state.success);
      onDone?.();
    } else if (state.error) {
      toast.error(state.error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <form action={formAction} className="space-y-4">
      {recommendation?.id ? (
        <input type="hidden" name="id" value={recommendation.id} />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field htmlFor="symbol" label="Stock symbol">
          <Input
            id="symbol"
            name="symbol"
            required
            maxLength={20}
            placeholder="RELIANCE"
            defaultValue={recommendation?.symbol || ''}
          />
        </Field>

        <Field htmlFor="company_name" label="Company name">
          <Input
            id="company_name"
            name="company_name"
            required
            placeholder="Reliance Industries Ltd"
            defaultValue={recommendation?.company_name || ''}
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field htmlFor="buy_range" label="Buy range">
          <Input
            id="buy_range"
            name="buy_range"
            required
            placeholder="₹2,880 - ₹2,940"
            defaultValue={recommendation?.buy_range || ''}
          />
        </Field>

        <Field htmlFor="target_price" label="Target price (₹)">
          <Input
            id="target_price"
            name="target_price"
            type="number"
            min="1"
            step="0.05"
            required
            placeholder="3250"
            defaultValue={recommendation?.target_price ?? ''}
          />
        </Field>

        <Field htmlFor="stop_loss" label="Stop-loss (₹)" hint="Optional">
          <Input
            id="stop_loss"
            name="stop_loss"
            type="number"
            min="1"
            step="0.05"
            placeholder="2760"
            defaultValue={recommendation?.stop_loss ?? ''}
          />
        </Field>
      </div>

      <Field htmlFor="rationale" label="Rationale" hint="Minimum 20 characters — shown to subscribers">
        <Textarea
          id="rationale"
          name="rationale"
          required
          minLength={20}
          rows={5}
          placeholder="Why this idea should work, what would invalidate it…"
          defaultValue={recommendation?.rationale || ''}
        />
      </Field>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3">
        <input
          type="checkbox"
          name="is_published"
          defaultChecked={recommendation?.is_published ?? false}
          className="mt-0.5 size-4 accent-emerald-600"
        />
        <span>
          <span className="block text-sm font-medium">Publish immediately</span>
          <span className="block text-xs text-muted-foreground">
            Visible to every active subscriber. Uncheck to keep it as a draft.
          </span>
        </span>
      </label>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {recommendation ? 'Save changes' : 'Create recommendation'}
        </Button>
      </div>
    </form>
  );
}
