import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Next.js 16 Proxy (formerly middleware).
 * - refreshes the Supabase session on every request
 * - optimistic auth guard for /dashboard and /admin
 * Real authorization (role checks, RLS) happens in layouts, actions and SQL.
 */

const PROTECTED_PREFIXES = ['/dashboard', '/admin'];
const SIGNED_IN_ONLY_PAGES = ['/login', '/signup'];

function isProtectedPath(pathname) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;

  // Razorpay calls this route directly — it authenticates with a signature.
  if (pathname.startsWith('/api/webhooks/')) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // Misconfigured environment: never crash the proxy, let route handlers
    // surface the real error.
    return supabaseResponse;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const redirectWithCookies = (destination) => {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = destination;
    redirectUrl.search = '';
    const response = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie);
    });
    return response;
  };

  if (!user && isProtectedPath(pathname)) {
    const next = `${pathname}${search ?? ''}`;
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.search = next && next !== '/' ? `?next=${encodeURIComponent(next)}` : '';
    const response = NextResponse.redirect(loginUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie);
    });
    return response;
  }

  if (user && SIGNED_IN_ONLY_PAGES.includes(pathname)) {
    return redirectWithCookies('/dashboard');
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Everything except static assets, images and the Razorpay webhook.
     */
    '/((?!_next/static|_next/image|favicon\\.ico|api/webhooks/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|woff2?)$).*)',
  ],
};
