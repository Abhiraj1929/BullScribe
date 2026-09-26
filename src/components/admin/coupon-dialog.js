'use client';

import { useActionState, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Plus, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { createCouponAction } from '@/app/admin/coupons/actions';

const initialState = { error: null, success: null };

export function CouponDialog() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button aria-label="New coupon" />}
      >
        <Plus className="size-4" />
        New coupon
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New coupon</DialogTitle>
          <DialogDescription>
            Customers can apply this code at checkout. It stays valid until you
            delete it or its expiry passes.
          </DialogDescription>
        </DialogHeader>

        <CouponForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function CouponForm({ onDone }) {
  const [state, formAction, pending] = useActionState(createCouponAction, initialState);
  const [type, setType] = useState('percent');
  const [appliesTo, setAppliesTo] = useState('first_cycle');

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
      <div className="space-y-2">
        <Label htmlFor="coupon-code">Code</Label>
        <Input
          id="coupon-code"
          name="code"
          required
          maxLength={24}
          placeholder="SAVE20"
          className="uppercase"
        />
        <p className="text-xs text-muted-foreground">
          Stored uppercase, e.g. <span className="font-medium">SAVE20</span>.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label>Discount type</Label>
          <input type="hidden" name="discount_type" value={type} />
          <Select value={type} onValueChange={setType}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Percentage (%)</SelectItem>
              <SelectItem value="flat">Flat amount (₹)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="coupon-value">
            {type === 'percent' ? 'Percent off' : 'Amount off (₹)'}
          </Label>
          <Input
            id="coupon-value"
            name="discount_value"
            type="number"
            min="1"
            max={type === 'percent' ? '100' : undefined}
            step={type === 'percent' ? '1' : '1'}
            required
            placeholder={type === 'percent' ? '20' : '500'}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Applies to</Label>
        <input type="hidden" name="applies_to" value={appliesTo} />
        <Select value={appliesTo} onValueChange={setAppliesTo}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Applies to" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="first_cycle">First billing cycle only</SelectItem>
            <SelectItem value="all_cycles">Every billing cycle</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          {appliesTo === 'first_cycle'
            ? 'Customer is charged the normal price and refunded the discount automatically after the first payment — cycle 2 onwards bills the full price.'
            : 'The price stays discounted for every billing cycle of the subscription.'}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="coupon-expires">Expires at</Label>
        <Input
          id="coupon-expires"
          name="expires_at"
          type="datetime-local"
          className="w-full"
        />
        <p className="text-xs text-muted-foreground">Optional — leave empty for no expiry.</p>
      </div>

      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Ticket className="size-4" />}
          Create coupon
        </Button>
      </div>
    </form>
  );
}
