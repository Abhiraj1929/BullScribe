import Link from 'next/link';
import { BarChart3, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { requireAdmin } from '@/lib/auth';
import { AdminNav } from '@/components/admin/admin-nav';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Admin' };

export default async function AdminLayout({ children }) {
  const { profile } = await requireAdmin('/admin');

  return (
    <div className="flex min-h-svh flex-col bg-muted/20">
      <header className="sticky top-0 z-30 border-b border-border bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-lg bg-zinc-900 text-white">
              <BarChart3 className="size-4" />
            </span>
            AlphaPicks
            <Badge className="ml-1 bg-zinc-900 text-white">
              <ShieldCheck className="size-3" />
              Admin
            </Badge>
          </Link>

          <p className="hidden text-sm text-muted-foreground sm:block">{profile.email}</p>
        </div>

        <div className="mx-auto w-full max-w-6xl">
          <AdminNav />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
}
