'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  CreditCard,
  LayoutDashboard,
  LineChart,
  Settings,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/recommendations', label: 'Recommendations', icon: LineChart },
  { href: '/dashboard/subscription', label: 'Subscription', icon: CreditCard },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
];

function useLinks(isAdmin) {
  const pathname = usePathname();
  const links = isAdmin
    ? [...LINKS, { href: '/admin', label: 'Admin', icon: ShieldCheck }]
    : LINKS;

  return links.map((link) => ({
    ...link,
    active:
      link.href === '/dashboard'
        ? pathname === '/dashboard'
        : pathname === link.href || pathname.startsWith(`${link.href}/`),
  }));
}

export function DashboardSidebar({ isAdmin = false, className }) {
  const links = useLinks(isAdmin);

  return (
    <aside className={cn('hidden w-60 shrink-0 border-r border-border lg:block', className)}>
      <nav className="sticky top-20 flex flex-col gap-1 p-3">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors',
              link.active
                ? 'bg-emerald-600/10 font-medium text-emerald-700'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            <link.icon className="size-4" />
            {link.label}
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export function DashboardMobileNav({ isAdmin = false, className }) {
  const links = useLinks(isAdmin);

  return (
    <nav
      className={cn(
        'flex gap-1 overflow-x-auto border-b border-border px-3 py-2 lg:hidden',
        className
      )}
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={cn(
            'flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors',
            link.active
              ? 'bg-emerald-600/10 font-medium text-emerald-700'
              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
          )}
        >
          <link.icon className="size-4" />
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
