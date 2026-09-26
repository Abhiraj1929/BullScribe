'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openRazorpayCheckout } from '@/lib/razorpay-checkout';
import { formatINR } from '@/lib/plans';
import { CouponField } from '@/components/checkout/coupon-field';

/**
 * Starts checkout for a plan. When `plan` is null the button acts as a plain
 * link-ish CTA (children are rendered as-is).
 *
 * Signed-in visitors get a coupon box; the validated code is sent with the
 * checkout request so the server charges the discounted amount.
 */
export function SubscribeButton({
  plan,
  isAuthenticated = false,
  nextPath = '/pricing',
  cancelExisting = false,
  className,
  children,
  variant = 'default',
  size = 'default',
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const [coupon, setCoupon] = useState(null);

  async function handleClick() {
    setError(null);

    if (!isAuthenticated) {
      router.push(`/signup?next=${encodeURIComponent(nextPath)}`);
      return;
    }

    setPending(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planCode: plan.code,
          cancelExisting,
          ...(coupon?.code ? { couponCode: coupon.code } : {}),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (coupon && /coupon/i.test(data.error || '')) setCoupon(null);
        throw new Error(data.error || 'Could not start checkout.');
      }

      await openRazorpayCheckout(data, {
        onSuccess: () => {
          router.push('/dashboard/subscription?checkout=success');
          router.refresh();
        },
        onError: (message) => {
          setError(message);
          setPending(false);
        },
        onClose: () => setPending(false),
      });
    } catch (err) {
      setError(err.message || 'Could not start checkout.');
      setPending(false);
    }
  }

  const showCouponBox = Boolean(plan) && isAuthenticated && !pending;

  return (
    <div className="space-y-3">
      {showCouponBox ? (
        <CouponField
          plan={plan}
          applied={coupon}
          onApply={setCoupon}
          onClear={() => setCoupon(null)}
        />
      ) : null}

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {coupon ? (
            <span className="text-sm text-muted-foreground line-through">
              {formatINR(coupon.pricePaise / 100)}
            </span>
          ) : null}
          <Button
            type="button"
            className={className}
            variant={variant}
            size={size}
            onClick={handleClick}
            disabled={pending}
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null}
            {pending ? 'Opening…' : children}
          </Button>
          {coupon ? (
            <span className="text-sm font-medium text-emerald-700">
              {formatINR(coupon.payablePaise / 100)} with {coupon.code}
            </span>
          ) : null}
        </div>
        {coupon?.appliesTo === 'first_cycle' ? (
          <p className="text-xs text-muted-foreground">
            You pay the full {formatINR(coupon.pricePaise / 100)} for the first
            payment — the {coupon.label} is refunded automatically right after,
            and every later cycle bills{' '}
            {formatINR(coupon.pricePaise / 100)}.
          </p>
        ) : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
      </div>
    </div>
  );
}
