import { SiteHeader } from '@/components/marketing/site-header';
import { SiteFooter } from '@/components/marketing/site-footer';
import { createSupabaseServer } from '@/lib/supabase/server';

// The header is auth-aware, so marketing pages render per request.
export const dynamic = 'force-dynamic';

export default async function MarketingLayout({ children }) {
  const supabase = await createSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader
        user={
          user
            ? {
                email: user.email,
                name: user.user_metadata?.full_name || null,
              }
            : null
        }
      />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}
