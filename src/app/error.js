'use client';

import { useEffect } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Error({ error, retry }) {
  useEffect(() => {
    console.error('[app error]', error);
  }, [error]);

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-semibold tracking-tight">!</p>
      <h1 className="text-xl font-medium">Something went wrong</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        An unexpected error occurred while loading this page. If it keeps
        happening, sign out and back in.
      </p>
      <Button onClick={() => retry()}>
        <RefreshCw className="size-4" />
        Try again
      </Button>
    </div>
  );
}
