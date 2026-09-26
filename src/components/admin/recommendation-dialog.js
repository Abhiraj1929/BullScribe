'use client';

import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { RecommendationForm } from '@/components/admin/recommendation-form';
import {
  createRecommendationAction,
  updateRecommendationAction,
} from '@/app/admin/recommendations/actions';

export function RecommendationDialog({ mode = 'create', recommendation = null }) {
  const [open, setOpen] = useState(false);
  const isCreate = mode === 'create';

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button
            variant={isCreate ? 'default' : 'ghost'}
            size={isCreate ? 'default' : 'icon-sm'}
            aria-label={isCreate ? 'New recommendation' : `Edit ${recommendation?.symbol}`}
          />
        }
      >
        {isCreate ? (
          <>
            <Plus className="size-4" />
            New recommendation
          </>
        ) : (
          <Pencil className="size-4" />
        )}
      </DialogTrigger>

      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            {isCreate ? 'New recommendation' : `Edit ${recommendation?.symbol}`}
          </DialogTitle>
          <DialogDescription>
            {isCreate
              ? 'Publish a researched idea to every active subscriber.'
              : 'Update the levels or reasoning behind this idea.'}
          </DialogDescription>
        </DialogHeader>

        <RecommendationForm
          action={isCreate ? createRecommendationAction : updateRecommendationAction}
          recommendation={recommendation}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
