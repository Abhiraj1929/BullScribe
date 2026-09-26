import { NextResponse } from 'next/server';
import { createSupabaseServer } from '@/lib/supabase/server';

function safeNext(next) {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return '/dashboard';
}

/**
 * OAuth / email-link callback.
 * Exchanges the `code` (or `token_hash` + `type`) for a session cookie and
 * then continues to the page the user originally requested.
 */
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const next = safeNext(searchParams.get('next'));
  const errorDescription = searchParams.get('error_description');

  const supabase = await createSupabaseServer();

  let authError = null;

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    authError = error;
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    authError = error;
  } else {
    authError = new Error(errorDescription || 'Missing authorization code');
  }

  if (authError) {
    const loginUrl = new URL('/login', origin);
    loginUrl.searchParams.set('error', authError.message || 'Could not sign you in');
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(new URL(next, origin));
}
