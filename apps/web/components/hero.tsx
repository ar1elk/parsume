'use client';

import Link from 'next/link';
import { ArrowRight, BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { AUTH_ROUTES, DOCS_ROUTE, PROTECTED_ROUTES } from '@/lib/constants';
import type { User } from '@supabase/supabase-js';

interface HeroProps {
  user: User | null;
}

const stagger = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

export default function Hero({ user }: HeroProps) {
  return (
    <section className="relative flex min-h-[calc(100vh-4rem)] items-center overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a2e_1px,transparent_1px),linear-gradient(to_bottom,#1a1a2e_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_110%)]"
      />

      <motion.div
        className="container relative mx-auto px-4"
        variants={stagger}
        initial="hidden"
        animate="visible"
      >
        <div className="flex flex-col items-center text-center">
          <motion.h1
            variants={fadeUp}
            className="max-w-5xl text-balance text-5xl font-bold tracking-tight md:text-7xl lg:text-8xl"
          >
            Parse resumes with
            <span className="text-primary"> AI precision</span>
          </motion.h1>

          <motion.p
            variants={fadeUp}
            className="mt-8 max-w-2xl text-pretty text-xl text-muted-foreground md:text-2xl"
          >
            One API call turns any resume into structured JSON. Parse, match,
            score, and analyze candidates in seconds — not weeks of regex and
            custom NLP.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-12 flex flex-col items-center gap-4 sm:flex-row"
          >
            <Button size="lg" className="gap-2 px-8 text-base" asChild>
              <Link
                href={user ? PROTECTED_ROUTES.DASHBOARD : AUTH_ROUTES.SIGNUP}
              >
                {user ? 'Go to Dashboard' : 'Get Started'}
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="gap-2 px-8 text-base"
              asChild
            >
              <Link href={DOCS_ROUTE}>
                <BookOpen aria-hidden="true" className="h-4 w-4" />
                View Docs
              </Link>
            </Button>
          </motion.div>

          <motion.div
            variants={fadeUp}
            className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-muted-foreground"
          >
            <span>Node.js, Python &amp; Go SDKs</span>
            <span className="hidden sm:inline" aria-hidden="true">
              |
            </span>
            <span>PDF &amp; DOCX support</span>
            <span className="hidden sm:inline" aria-hidden="true">
              |
            </span>
            <span>Four powerful endpoints</span>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
