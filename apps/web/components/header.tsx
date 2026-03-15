'use client';

import { signOut } from '@/app/auth/actions';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  AUTH_ROUTES,
  DOCS_ROUTE,
  HOME_ENDPOINT,
  PROTECTED_ROUTES,
} from '@/lib/constants';
import type { User } from '@supabase/supabase-js';
import { Menu, Terminal, X } from 'lucide-react';
import { MdDashboard } from 'react-icons/md';
import Link from 'next/link';
import { useState } from 'react';

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'How it Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
  { label: 'Docs', href: DOCS_ROUTE },
];

interface HeaderProps {
  user: User | null;
}

export default function Header({ user }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    await signOut();
    window.location.replace(HOME_ENDPOINT);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Terminal
              aria-hidden="true"
              className="h-4 w-4 text-primary-foreground"
            />
          </div>
          <span className="font-semibold">Cheetah-Res</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="text-sm text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span className="max-w-[200px] truncate text-sm text-muted-foreground">
                {user.email}
              </span>
              <Button size="sm" asChild>
                <Link
                  href={PROTECTED_ROUTES.DASHBOARD}
                  className="flex items-center justify-center gap-1.5"
                >
                  <MdDashboard aria-hidden="true" className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSignOut}
                disabled={signingOut}
              >
                {signingOut ? <Spinner /> : 'Sign Out'}
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href={AUTH_ROUTES.LOGIN}>Sign In</Link>
              </Button>
              <Button size="sm" asChild>
                <Link href={AUTH_ROUTES.SIGNUP}>Get API Key</Link>
              </Button>
            </>
          )}
        </div>

        <button
          className="flex min-h-[44px] min-w-[44px] items-center justify-center md:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-menu"
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {mobileMenuOpen && (
        <div
          id="mobile-menu"
          className="border-t border-border bg-background md:hidden"
        >
          <nav
            aria-label="Mobile navigation"
            className="container mx-auto flex flex-col gap-1 px-4 py-4"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                className="flex min-h-[44px] items-center text-sm text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </a>
            ))}
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              {user ? (
                <>
                  <span className="text-sm text-muted-foreground">
                    {user.email}
                  </span>
                  <Button size="sm" asChild>
                    <Link
                      href={PROTECTED_ROUTES.DASHBOARD}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-center gap-1.5"
                    >
                      <MdDashboard aria-hidden="true" className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleSignOut();
                    }}
                    disabled={signingOut}
                  >
                    {signingOut ? <Spinner /> : 'Sign Out'}
                  </Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" asChild>
                    <Link
                      href={AUTH_ROUTES.LOGIN}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Sign In
                    </Link>
                  </Button>
                  <Button size="sm" asChild>
                    <Link
                      href={AUTH_ROUTES.SIGNUP}
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      Get API Key
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
