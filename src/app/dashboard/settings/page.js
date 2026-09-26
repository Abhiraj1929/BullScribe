import { BadgeCheck, KeyRound, Mail, ShieldCheck, UserRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { requireUser, getProfile } from '@/lib/auth';
import { formatDate } from '@/lib/subscription';
import { ProfileForm, PasswordForm } from '@/components/dashboard/settings-forms';

export const metadata = { title: 'Settings' };
export const dynamic = 'force-dynamic';

export default async function SettingsPage() {
  const { supabase, user } = await requireUser('/dashboard/settings');
  const profile = await getProfile(supabase, user.id);

  const provider = user.app_metadata?.provider || 'email';
  const fullName = profile?.full_name || user.user_metadata?.full_name || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Account settings</h1>
        <p className="text-sm text-muted-foreground">
          Your profile and login credentials.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserRound className="size-4" />
              Profile
            </CardTitle>
            <CardDescription>
              Shown in your account menu and admin records.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProfileForm defaultName={fullName} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="size-4" />
              Password
            </CardTitle>
            <CardDescription>
              {provider === 'google'
                ? 'You signed in with Google, so there is no local password to change.'
                : 'Use at least 8 characters.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {provider === 'google' ? (
              <p className="text-sm text-muted-foreground">
                Password changes are managed by your Google account.
              </p>
            ) : (
              <PasswordForm />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="size-4" />
            Account details
          </CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Mail className="size-3.5" />
                Email
              </dt>
              <dd className="mt-1 text-sm font-medium">{user.email}</dd>
            </div>

            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <ShieldCheck className="size-3.5" />
                Role
              </dt>
              <dd className="mt-1">
                <Badge variant="outline" className="capitalize">
                  {profile?.role || 'user'}
                </Badge>
              </dd>
            </div>

            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <BadgeCheck className="size-3.5" />
                Sign-in method
              </dt>
              <dd className="mt-1 text-sm font-medium capitalize">{provider}</dd>
            </div>

            <div className="rounded-lg bg-muted/60 p-3">
              <dt className="text-xs text-muted-foreground">Member since</dt>
              <dd className="mt-1 text-sm font-medium">
                {formatDate(profile?.created_at || user.created_at)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
