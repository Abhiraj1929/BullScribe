'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { openRazorpayCheckout } from '@/lib/razorpay-checkout';

/**
 * Starts checkout for a plan. When `plan` is null the button acts as a plain
 * link-ish CTA (children are rendered as-is).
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
        body: JSON.stringify({ planCode: plan.code, cancelExisting }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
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

  return (
    <div className="space-y-2">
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
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
