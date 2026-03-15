import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AUTH_ROUTES, DOCS_ROUTE, PROTECTED_ROUTES } from '@/lib/constants';
import type { User } from '@supabase/supabase-js';

interface HeroProps {
  user: User | null;
}

export default function Hero({ user }: HeroProps) {
  return (
    <section className="relative overflow-hidden py-24 md:py-32">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a2e_1px,transparent_1px),linear-gradient(to_bottom,#1a1a2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]"
      />

      <div className="container relative mx-auto px-4">
        <div className="flex flex-col items-center text-center">

          <h1 className="max-w-4xl text-balance text-4xl font-bold tracking-tight md:text-6xl lg:text-7xl">
            Parse resumes with
            <span className="text-primary"> AI precision</span>
          </h1>

          <p className="mt-6 max-w-2xl text-pretty text-lg text-muted-foreground md:text-xl">
            Add AI-powered resume parsing, job matching, skill gap analysis, and
            ATS scoring to your applications with a single API call.
          </p>

          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
            <Button size="lg" className="gap-2 px-8" asChild>
              <Link
                href={user ? PROTECTED_ROUTES.DASHBOARD : AUTH_ROUTES.SIGNUP}
              >
                {user ? 'Go to Dashboard' : 'Start Free Trial'}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="gap-2 px-8" asChild>
              <Link href={DOCS_ROUTE}>
                <BookOpen aria-hidden="true" className="h-4 w-4" />
                View Docs
              </Link>
            </Button>
          </div>

          <p className="mt-12 text-sm text-muted-foreground">
            Node.js &amp; Python SDKs available
          </p>
        </div>
      </div>
    </section>
  );
}
