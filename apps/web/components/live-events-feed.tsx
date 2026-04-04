'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import ScrollReveal from './scroll-reveal';

interface FeedEvent {
  id: number;
  endpoint: string;
  filename: string;
  duration: string;
  result: string;
}

const ENDPOINTS = ['parse', 'match', 'score', 'gaps'] as const;
const FILENAMES = [
  'sarah_chen_resume.pdf',
  'james_wilson_cv.docx',
  'elena_rodriguez.pdf',
  'michael_park_resume.pdf',
  'ana_petrov_cv.docx',
  'david_okonkwo.pdf',
  'maria_santos_resume.pdf',
  'alex_johnson_cv.pdf',
  'priya_sharma.docx',
  'lucas_martin_resume.pdf',
];
const RESULTS_BY_ENDPOINT: Record<string, string[]> = {
  parse: ['23 fields', '18 fields', '31 fields', '26 fields'],
  match: ['94% match', '72% match', '88% match', '61% match'],
  score: ['A grade', 'B+ grade', 'A- grade', 'C+ grade'],
  gaps: ['3 gaps', '7 gaps', '1 gap', '5 gaps'],
};

const ENDPOINT_COLORS: Record<string, string> = {
  parse: 'text-sky-400',
  match: 'text-emerald-400',
  score: 'text-amber-400',
  gaps: 'text-rose-400',
};

const MAX_VISIBLE = 8;
const EVENT_INTERVAL_MS = 1800;

const INITIAL_SEED_COUNT = 5;

function generateEvent(id: number): FeedEvent {
  const endpoint = ENDPOINTS[Math.floor(Math.random() * ENDPOINTS.length)];
  const filename = FILENAMES[Math.floor(Math.random() * FILENAMES.length)];
  const results = RESULTS_BY_ENDPOINT[endpoint];
  const result = results[Math.floor(Math.random() * results.length)];
  const duration = `${(0.8 + Math.random() * 2.2).toFixed(1)}s`;

  return { id, endpoint, filename, duration, result };
}

export default function LiveEventsFeed() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [totalProcessed, setTotalProcessed] = useState(12847);
  const seeded = useRef(false);

  useEffect(() => {
    if (!isInView) return;

    let id = 0;

    if (!seeded.current) {
      seeded.current = true;
      const seed: FeedEvent[] = [];
      for (let i = 0; i < INITIAL_SEED_COUNT; i++) {
        seed.push(generateEvent(id++));
      }
      setEvents(seed);
    }

    const interval = setInterval(() => {
      setEvents((prev) => {
        const next = [generateEvent(id++), ...prev];
        return next.slice(0, MAX_VISIBLE);
      });
      setTotalProcessed((prev) => prev + 1);
    }, EVENT_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isInView]);

  return (
    <section className="py-24 md:py-32" ref={ref}>
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Processing resumes at scale
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Real-time resume intelligence for your hiring pipeline
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <div className="mx-auto mt-12 max-w-2xl">
            <div className="overflow-hidden rounded-lg border border-border bg-card">
              <div className="flex items-center justify-between border-b border-border px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    Live
                  </span>
                </div>
                <motion.span
                  key={totalProcessed}
                  initial={{ opacity: 0.5 }}
                  animate={{ opacity: 1 }}
                  className="font-mono text-xs text-muted-foreground"
                >
                  {totalProcessed.toLocaleString()} processed
                </motion.span>
              </div>

              <div className="divide-y divide-border/50 overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  {events.map((event) => (
                    <motion.div
                      key={event.id}
                      layout
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="flex items-center justify-between px-4 py-2.5"
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <span
                          className={`shrink-0 font-mono text-xs font-semibold uppercase ${ENDPOINT_COLORS[event.endpoint]}`}
                        >
                          {event.endpoint}
                        </span>
                        <span className="truncate font-mono text-xs text-foreground/70">
                          {event.filename}
                        </span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className="font-mono text-xs text-foreground/90">
                          {event.result}
                        </span>
                        <span className="font-mono text-xs text-muted-foreground">
                          {event.duration}
                        </span>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
