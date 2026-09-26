'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STORAGE_KEY = 'bullscribe:disclaimer-ack';
const SHOW_AFTER_MS = 30_000;
const REMIND_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * One-off disclosure shown 30 seconds after a visitor lands on the site.
 * Acknowledgement is remembered for 30 days, then it appears again.
 */
export function DisclaimerPopup() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let ackedAt = 0;
    try {
      ackedAt = Number(window.localStorage.getItem(STORAGE_KEY)) || 0;
    } catch {
      ackedAt = 0;
    }

    if (Date.now() - ackedAt < REMIND_AFTER_MS) return undefined;

    const timer = window.setTimeout(() => setOpen(true), SHOW_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, []);

  function acknowledge() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(Date.now()));
    } catch {
      // Storage may be blocked — the popup will simply show next visit.
    }
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) acknowledge();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            <AlertTriangle className="size-4 shrink-0 text-amber-600" />
            Educational content only
          </DialogTitle>
          <DialogDescription>
            Please read this before you continue on Bullscribe.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm text-muted-foreground">
          <p>
            <span className="font-medium text-foreground">
              Bullscribe is not registered with SEBI
            </span>{' '}
            as an Investment Adviser or a Research Analyst. We are an education
            and research platform — nothing on this website is personalised
            investment advice.
          </p>
          <p>
            Every stock idea, buy range, target, stop-loss and newsletter is
            published for{' '}
            <span className="font-medium text-foreground">
              educational and informational purposes only
            </span>
            . It is not a solicitation or a personalised recommendation to buy
            or sell any security.
          </p>
          <p>
            Investments in securities are subject to market risks. Read all
            related documents carefully. Past performance is not indicative of
            future results, and you may lose part or all of the capital you
            invest — never invest money you cannot afford to lose.
          </p>
          <p>
            Do your own research, or consult a SEBI-registered investment
            adviser, before acting on anything you read here. Subscriptions pay
            for access to content, not for investment advice.
          </p>
        </div>

        <DialogFooter>
          <Button type="button" onClick={acknowledge}>
            I understand — continue
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
