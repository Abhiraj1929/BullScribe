'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Loader2, RefreshCw, ShieldOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
import { SubscribeButton } from '@/components/checkout/subscribe-button';

export function SubscriptionManager({
  plans,
  currentPlanCode,
  canManageRecurring,
  isOneTime,
  hasSubscription,
}) {
  const router = useRouter();
  const [pending, setPending] = useState(null);

  const availablePlans = plans.filter((plan) => plan.code !== currentPlanCode);

  async function handleCancel(mode) {
    setPending(mode);
    try {
      const res = await fetch('/api/subscriptions/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(data.error || 'Could not cancel the subscription.');
      }

      toast.success(
        mode === 'cycle_end'
          ? 'Subscription will end at the end of the billing period.'
          : 'Subscription canceled.'
      );
      router.refresh();
    } catch (error) {
      toast.error(error.message || 'Something went wrong.');
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-6">
      {canManageRecurring && !isOneTime ? (
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-start gap-3">
            <RefreshCw className="mt-0.5 size-4 text-muted-foreground" />
            <div className="flex-1">
              <p className="font-medium">Change plan</p>
              <p className="text-sm text-muted-foreground">
                Upgrades and downgrades start immediately; your current plan is
                stopped at the end of its billing period.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-2">
              <Label htmlFor="plan-select">New plan</Label>
              <PlanSelect plans={availablePlans} />
            </div>
          </div>
        </section>
      ) : null}

      {hasSubscription && canManageRecurring ? (
        <section className="rounded-xl border border-destructive/30 bg-card p-5">
          <div className="flex items-start gap-3">
            <ShieldOff className="mt-0.5 size-4 text-destructive" />
            <div className="flex-1">
              <p className="font-medium">Cancel subscription</p>
              <p className="text-sm text-muted-foreground">
                Canceling at period end keeps your access until the paid time is
                over and stops the next auto-debit.
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              disabled={pending !== null}
              onClick={() => handleCancel('cycle_end')}
            >
              {pending === 'cycle_end' ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Cancel at period end
            </Button>

            <AlertDialog>
              <AlertDialogTrigger
                render={<Button variant="destructive" disabled={pending !== null} />}
              >
                {pending === 'immediate' ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                Cancel immediately
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel immediately?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Your access ends right now and future renewals stop. Because
                    the research is delivered instantly, the current period is
                    not refunded.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel variant="outline">Keep subscription</AlertDialogCancel>
                  <AlertDialogCancel
                    variant="destructive"
                    onClick={() => handleCancel('immediate')}
                  >
                    Yes, cancel
                  </AlertDialogCancel>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </section>
      ) : null}

      {isOneTime ? (
        <section className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
          This is a one-time lifetime purchase — there is nothing to cancel and
          no card is charged again.
        </section>
      ) : null}
    </div>
  );
}

function PlanSelect({ plans }) {
  const [value, setValue] = useState(plans[0]?.code ?? '');
  const selected = plans.find((plan) => plan.code === value) ?? plans[0];

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <Select value={value} onValueChange={setValue}>
        <SelectTrigger className="w-full sm:w-56">
          <SelectValue placeholder="Choose a plan" />
        </SelectTrigger>
        <SelectContent>
          {plans.map((plan) => (
            <SelectItem key={plan.code} value={plan.code}>
              {plan.name} — {plan.billingLabel}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selected ? (
        <SubscribeButton
          plan={selected}
          isAuthenticated
          cancelExisting
          nextPath="/dashboard/subscription"
          variant={selected.highlighted ? 'default' : 'outline'}
        >
          Switch to {selected.name}
        </SubscribeButton>
      ) : null}
    </div>
  );
}
