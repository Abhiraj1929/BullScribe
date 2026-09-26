'use client';

import { useState } from 'react';
import { Check, Loader2, Ticket, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/**
 * "Have a coupon?" box shown above the pay button. Validates the code against
 * `/api/coupons/validate` and reports the result to the parent, which then
 * sends `couponCode` along with the checkout request.
 */
export function CouponField({ plan, applied, onApply, onClear }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  if (!plan) return null;

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, planCode: plan.code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not apply the coupon.');

      onApply?.({
        code: data.code,
        label: data.label,
        appliesTo: data.appliesTo,
        scopeLabel: data.scopeLabel,
        pricePaise: data.pricePaise,
        discountPaise: data.discountPaise,
        payablePaise: data.payablePaise,
      });
      setCode('');
      setOpen(false);
    } catch (err) {
      setError(err.message || 'Could not apply the coupon.');
    } finally {
      setBusy(false);
    }
  }

  if (applied) {
    const scope =
      applied.appliesTo === 'first_cycle' ? ' · first cycle only' : '';
    return (
      <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-600/30 bg-emerald-600/5 px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <Check className="size-4 shrink-0 text-emerald-700" />
          <span className="font-medium text-emerald-700">{applied.code}</span>
          <span className="truncate text-muted-foreground">
            applied — {applied.label}
            {scope}
          </span>
        </span>
        <button
          type="button"
          onClick={() => {
            onClear?.();
            setError(null);
          }}
          className="flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <X className="size-3.5" />
          Remove
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 underline-offset-4 hover:underline"
        >
          <Ticket className="size-3.5" />
          Have a coupon?
        </button>
      ) : (
        <div className="flex gap-2">
          <Input
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                if (code.trim()) apply();
              }
            }}
            placeholder="Coupon code"
            className="uppercase"
            aria-label="Coupon code"
            autoFocus
          />
          <Button
            type="button"
            variant="outline"
            onClick={apply}
            disabled={busy || !code.trim()}
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Ticket className="size-4" />}
            Apply
          </Button>
        </div>
      )}

      {error ? <p className="text-xs text-destructive">{error}</p> : null}
    </div>
  );
}
