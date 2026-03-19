'use client';

import { signOut } from '@/app/auth/actions';
import { DOCS_ROUTE, HOME_ENDPOINT } from '@/lib/constants';
import type { User } from '@supabase/supabase-js';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import LogoLink from './auth-form/logo-link';
import AuthButtons from './auth-buttons';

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

  function closeMobileMenu() {
    setMobileMenuOpen(false);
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
        <LogoLink />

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
          <AuthButtons
            user={user}
            signingOut={signingOut}
            onSignOut={handleSignOut}
            variant="desktop"
          />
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
                onClick={closeMobileMenu}
              >
                {link.label}
              </a>
            ))}
            <div className="flex flex-col gap-2 border-t border-border pt-4">
              <AuthButtons
                user={user}
                signingOut={signingOut}
                onSignOut={handleSignOut}
                onCloseMobile={closeMobileMenu}
                variant="mobile"
              />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
