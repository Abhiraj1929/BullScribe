import Link from 'next/link';
import { ArrowLeft, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Shown at /admin for a signed-in user who is not (yet) the admin.
 * No redirect — it tells you exactly which SQL to run in Supabase.
 */
export function AdminAccessRequired({ email, profileExists }) {
  const verifySql = 'select email, role from public.profiles;';
  const promoteSql = profileExists
    ? `update public.profiles\n  set role = 'admin'\n  where email = '${email ?? ''}';`
    : `-- No profile row exists for this login yet.\n-- Run 0001_init.sql (creates profiles + signup trigger), sign up again,\n-- then:\nupdate public.profiles\n  set role = 'admin'\n  where email = '${email ?? ''}';`;

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4">
      <div className="w-full max-w-xl rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="flex size-12 items-center justify-center rounded-xl bg-amber-500/10 text-amber-700">
          <ShieldAlert className="size-6" />
        </div>

        <h1 className="mt-5 text-xl font-semibold tracking-tight">Admin access required</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          You are signed in as{' '}
          <span className="font-medium text-foreground">{email}</span>
          {profileExists
            ? ', but its role is still `user`. Make yourself the admin in Supabase — no app step needed.'
            : ', but this login has no profile row, so the schema migration may be missing.'}
        </p>

        <p className="mt-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Supabase → SQL Editor → New query → Run
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 text-xs leading-5">
          {promoteSql}
        </pre>

        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Verify
        </p>
        <pre className="mt-2 overflow-x-auto rounded-lg border border-border bg-muted/40 p-4 text-xs leading-5">
          {verifySql}
        </pre>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button render={<Link href="/admin" />} nativeButton={false}>
            <RefreshCw className="size-4" />
            I ran it — reload
          </Button>
          <Button
            variant="outline"
            render={<Link href="/dashboard" />}
            nativeButton={false}
          >
            <ArrowLeft className="size-4" />
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
