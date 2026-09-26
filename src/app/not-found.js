import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-6xl font-semibold tracking-tight">404</p>
      <h1 className="text-xl font-medium">This page does not exist</h1>
      <p className="max-w-md text-sm text-muted-foreground">
        The link may be outdated, or the page has moved. Head back to the home
        page and try again.
      </p>
      <div className="flex gap-2">
        <Button render={<Link href="/" />} nativeButton={false}>Back home</Button>
        <Button render={<Link href="/dashboard" />} nativeButton={false} variant="outline">
          Dashboard
        </Button>
      </div>
    </div>
  );
}
