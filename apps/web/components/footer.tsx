import Link from 'next/link';
import { Terminal } from 'lucide-react';
import {
  ACCESSIBILITY_ROUTE,
  DOCS_ROUTE,
  PRIVACY_ROUTE,
  SUPPORT_EMAIL,
  TERMS_ROUTE,
} from '@/lib/constants';

const links = {
  product: [
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
  ],
  developers: [
    { label: 'Documentation', href: DOCS_ROUTE },
    { label: 'API Reference', href: `${DOCS_ROUTE}#api-reference` },
    { label: 'Examples', href: `${DOCS_ROUTE}#examples` },
  ],
  company: [{ label: 'Contact', href: `mailto:${SUPPORT_EMAIL}` }],
  legal: [
    { label: 'Privacy', href: PRIVACY_ROUTE },
    { label: 'Terms', href: TERMS_ROUTE },
    { label: 'Accessibility', href: ACCESSIBILITY_ROUTE },
  ],
};

export default function Footer() {
  return (
    <footer className="border-t border-border bg-card py-12 md:py-16">
      <div className="container mx-auto px-4">
        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-1">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
                <Terminal
                  aria-hidden="true"
                  className="h-4 w-4 text-primary-foreground"
                />
              </div>
              <span className="font-semibold">Cheetah-Res</span>
            </Link>
            <p className="mt-4 text-sm text-muted-foreground">
              AI-powered resume parsing and analysis for modern recruitment
              software.
            </p>
          </div>

          <div>
            <h3 className="font-semibold">Product</h3>
            <ul className="mt-4 space-y-1">
              {links.product.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Developers</h3>
            <ul className="mt-4 space-y-1">
              {links.developers.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Company</h3>
            <ul className="mt-4 space-y-1">
              {links.company.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-semibold">Legal</h3>
            <ul className="mt-4 space-y-1">
              {links.legal.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-[44px] items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-border pt-8">
          <p className="text-center text-sm text-muted-foreground">
            &copy; {new Date().getFullYear()} Cheetah-Res. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
