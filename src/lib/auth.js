import { redirect } from 'next/navigation';
import { createSupabaseServer } from '@/lib/supabase/server';

/**
 * Returns `{ supabase, user }`. Redirects to the login page when nobody is
 * signed in. `next` preserves the page the visitor originally requested.
 */
export async function requireUser(nextPath = '/dashboard') {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const suffix = nextPath && nextPath !== '/' ? `?next=${encodeURIComponent(nextPath)}` : '';
    redirect(`/login${suffix}`);
  }

  return { supabase, user };
}

/**
 * Returns `{ supabase, user, profile }` for admins (role = 'admin'), otherwise
 * redirects to the customer dashboard. Route Handlers / Server Actions that
 * mutate admin data must call this (the proxy check is only an optimistic
 * guard, and RLS re-checks the role in the database).
 */
export async function requireAdmin(nextPath = '/admin') {
  const { supabase, user } = await requireUser(nextPath);

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, user_id, email, full_name, role, created_at')
    .eq('user_id', user.id)
    .maybeSingle();

  if (!profile || profile.role !== 'admin') {
    redirect('/dashboard');
  }

  return { supabase, user, profile };
}

export async function getProfile(supabase, userId) {
  const { data } = await supabase
    .from('profiles')
    .select('id, user_id, email, full_name, role, created_at')
    .eq('user_id', userId)
    .maybeSingle();
  return data ?? null;
}

/**
 * Same as getProfile, but creates the row when it is missing. The signup
 * trigger from 0001_init.sql only fires for users created *after* the
 * migration ran — accounts that already existed (a Google login, for example)
 * never got a profile row and would otherwise stay invisible.
 */
export async function ensureProfile(supabase, user) {
  const existing = await getProfile(supabase, user.id);
  if (existing) return existing;

  const { error } = await supabase.from('profiles').insert({
    user_id: user.id,
    email: user.email ?? '',
    full_name: user.user_metadata?.full_name ?? user.user_metadata?.name ?? null,
    role: 'user',
  });
  if (error) return null;

  return getProfile(supabase, user.id);
}

/** Most recent subscription row for a user (newest first). */
export async function getLatestSubscription(supabase, userId) {
  const { data } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1);
  return data?.[0] ?? null;
}
