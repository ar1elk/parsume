'use client';

import Link from 'next/link';
import { MdDashboard } from 'react-icons/md';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AUTH_ROUTES, PROTECTED_ROUTES } from '@/lib/constants';
import type { User } from '@supabase/supabase-js';

interface AuthButtonsProps {
  user: User | null;
  signingOut: boolean;
  onSignOut: () => void;
  onCloseMobile?: () => void;
  variant: 'desktop' | 'mobile';
}

export default function AuthButtons({
  user,
  signingOut,
  onSignOut,
  onCloseMobile,
  variant,
}: AuthButtonsProps) {
  const isMobile = variant === 'mobile';

  if (user) {
    return (
      <>
        <span
          className={
            isMobile
              ? 'text-sm text-muted-foreground'
              : 'max-w-[200px] truncate text-sm text-muted-foreground'
          }
        >
          {user.email}
        </span>
        <Button size="sm" asChild>
          <Link
            href={PROTECTED_ROUTES.DASHBOARD}
            onClick={onCloseMobile}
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
            onCloseMobile?.();
            onSignOut();
          }}
          disabled={signingOut}
        >
          {signingOut ? <Spinner /> : 'Sign Out'}
        </Button>
      </>
    );
  }

  return (
    <>
      <Button variant={isMobile ? 'outline' : 'ghost'} size="sm" asChild>
        <Link href={AUTH_ROUTES.LOGIN} onClick={onCloseMobile}>
          Sign In
        </Link>
      </Button>
      <Button size="sm" asChild>
        <Link href={AUTH_ROUTES.SIGNUP} onClick={onCloseMobile}>
          Get API Key
        </Link>
      </Button>
    </>
  );
}
