import Link from 'next/link';
import { BarChart3 } from 'lucide-react';

const COLUMNS = [
  {
    title: 'Product',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/pricing', label: 'Pricing' },
      { href: '/#how-it-works', label: 'How it works' },
      { href: '/#faq', label: 'FAQ' },
    ],
  },
  {
    title: 'Account',
    links: [
      { href: '/signup', label: 'Create account' },
      { href: '/login', label: 'Sign in' },
      { href: '/dashboard', label: 'Dashboard' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { href: '/pricing', label: 'Terms of use' },
      { href: '/pricing', label: 'Privacy policy' },
      { href: '/pricing', label: 'Refund policy' },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-muted/30">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.5fr_repeat(3,1fr)]">
        <div className="space-y-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <BarChart3 className="size-4" />
            </span>
            AlphaPicks
          </Link>
          <p className="max-w-xs text-sm text-muted-foreground">
            Research-backed stock recommendations with defined entry, target and
            stop-loss levels.
          </p>
        </div>

        {COLUMNS.map((column) => (
          <div key={column.title}>
            <p className="mb-3 text-sm font-medium">{column.title}</p>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.label}`}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} AlphaPicks. All rights reserved.</p>
          <p>
            Not SEBI-registered investment advice. Markets carry risk — invest
            responsibly.
          </p>
        </div>
      </div>
    </footer>
  );
}
