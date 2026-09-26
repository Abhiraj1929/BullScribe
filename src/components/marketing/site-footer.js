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
            Bullscribe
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
        <div className="mx-auto w-full max-w-6xl space-y-4 px-4 py-8 sm:px-6">
          <p className="text-sm font-semibold">Disclaimer</p>
          <div className="max-w-4xl space-y-3 text-xs leading-relaxed text-muted-foreground">
            <p>
              Bullscribe — including its website, newsletters, dashboards and
              stock ideas — is an{' '}
              <span className="font-medium text-foreground">
                educational and informational service only
              </span>
              . Bullscribe is{' '}
              <span className="font-medium text-foreground">
                not registered with the Securities and Exchange Board of India
                (SEBI) as an Investment Adviser or a Research Analyst
              </span>
              , and none of its content is personalised investment advice, a
              portfolio recommendation, or an offer or solicitation to buy or
              sell any security.
            </p>
            <p>
              All views, levels, targets and stop-losses are published for
              general education and are not tailored to your financial
              situation, risk appetite or objectives. Investments in securities
              and mutual funds are subject to market risks; read all related
              documents carefully. Past performance is never a guarantee of
              future results, and you may lose part or all of the capital you
              invest.
            </p>
            <p>
              You are solely responsible for your investment decisions. Do your
              own research, or consult a SEBI-registered investment adviser,
              before acting on anything published here. Subscriptions pay for
              access to content, not for investment advice. Bullscribe, its
              promoters, employees and authors are not liable for any loss
              arising from the use of this content.
            </p>
          </div>
        </div>
      </div>

      <div className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} Bullscribe. All rights reserved.</p>
          <p>Not SEBI-registered investment advice. Markets carry risk — invest responsibly.</p>
        </div>
      </div>
    </footer>
  );
}
