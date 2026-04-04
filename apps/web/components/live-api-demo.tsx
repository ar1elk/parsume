'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import ScrollReveal from './scroll-reveal';

const REQUEST_CODE = `curl -X POST https://api.parsume.com/resume/parse \\
  -H "Authorization: Bearer parsume_k7x..." \\
  -F "resume=@resume.pdf"`;

const RESPONSE_LINES = [
  '{',
  '  "personal_info": {',
  '    "full_name": "Jane Smith",',
  '    "email": "jane.smith@email.com",',
  '    "phone": "+1 (555) 123-4567",',
  '    "location": "San Francisco, CA"',
  '  },',
  '  "experience": [{',
  '    "company": "TechCorp Inc.",',
  '    "title": "Senior Software Engineer",',
  '    "achievements": [',
  '      "Led team of 5 engineers",',
  '      "Reduced API latency by 40%"',
  '    ]',
  '  }],',
  '  "skills": {',
  '    "technical": ["Python", "TypeScript", "Go"],',
  '    "frameworks": ["NestJS", "React", "FastAPI"]',
  '  },',
  '  "seniority_level": "senior",',
  '  "total_years_experience": 6',
  '}',
];

const LINE_DELAY_MS = 60;
const CHAR_DELAY_MS = 18;
const PAUSE_AFTER_TYPE_MS = 600;

export default function LiveApiDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [typedChars, setTypedChars] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);
  const [showResponse, setShowResponse] = useState(false);
  const responseRef = useRef<HTMLDivElement>(null);
  const requestDone = typedChars >= REQUEST_CODE.length;

  // Type the request character by character
  useEffect(() => {
    if (!isInView) return;
    if (typedChars >= REQUEST_CODE.length) return;

    const timer = setTimeout(() => {
      setTypedChars((prev) => prev + 1);
    }, CHAR_DELAY_MS);

    return () => clearTimeout(timer);
  }, [isInView, typedChars]);

  // Start response after typing finishes
  useEffect(() => {
    if (!requestDone) return;

    const timer = setTimeout(() => {
      setShowResponse(true);
    }, PAUSE_AFTER_TYPE_MS);

    return () => clearTimeout(timer);
  }, [requestDone]);

  useEffect(() => {
    if (!showResponse) return;
    if (visibleLines >= RESPONSE_LINES.length) return;

    const timer = setTimeout(() => {
      setVisibleLines((prev) => prev + 1);
      responseRef.current?.scrollTo({
        top: responseRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, LINE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [showResponse, visibleLines]);

  return (
    <section id="demo" className="py-24 md:py-32" ref={ref}>
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              See it in action
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              One request. Structured JSON in under 3 seconds.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <div className="mx-auto mt-12 max-w-4xl">
            <div className="grid gap-4 md:grid-cols-2">
              {/* Request panel */}
              <motion.div
                initial={{ opacity: 0.5 }}
                whileInView={{ opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8 }}
                className="overflow-hidden rounded-lg border border-border bg-card"
              >
                <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                  <div className="h-3 w-3 rounded-full bg-red-500/60" />
                  <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
                  <div className="h-3 w-3 rounded-full bg-green-500/60" />
                  <span className="ml-2 text-xs text-muted-foreground">
                    Request
                  </span>
                </div>
                <div className="p-4">
                  <pre className="text-sm leading-relaxed text-foreground/90">
                    <code>
                      {REQUEST_CODE.slice(0, typedChars)}
                      {!requestDone && (
                        <motion.span
                          animate={{ opacity: [1, 0] }}
                          transition={{
                            duration: 0.5,
                            repeat: Infinity,
                            repeatType: 'reverse',
                          }}
                          className="inline-block h-4 w-1.5 translate-y-0.5 bg-primary"
                        />
                      )}
                    </code>
                  </pre>
                </div>
              </motion.div>

              {/* Response panel */}
              <div
                className={`overflow-hidden rounded-lg border bg-card transition-colors duration-500 ${
                  showResponse && visibleLines < RESPONSE_LINES.length
                    ? 'border-primary/40'
                    : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full bg-red-500/60" />
                    <div className="h-3 w-3 rounded-full bg-yellow-500/60" />
                    <div className="h-3 w-3 rounded-full bg-green-500/60" />
                    <span className="ml-2 text-xs text-muted-foreground">
                      Response
                    </span>
                  </div>
                  {showResponse && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="text-xs text-emerald-400"
                    >
                      200 OK — 1.2s
                    </motion.span>
                  )}
                </div>
                <div
                  ref={responseRef}
                  className="h-[320px] overflow-y-auto p-4"
                >
                  {!showResponse && (
                    <div className="flex h-full items-center justify-center">
                      <motion.div
                        animate={{ opacity: [0.3, 1, 0.3] }}
                        transition={{
                          duration: 1.2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="text-sm text-muted-foreground"
                      >
                        Processing resume...
                      </motion.div>
                    </div>
                  )}
                  {showResponse && (
                    <pre className="text-sm leading-relaxed">
                      <code>
                        {RESPONSE_LINES.slice(0, visibleLines).map(
                          (line, i) => (
                            <motion.span
                              key={i}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ duration: 0.15 }}
                              className="block"
                            >
                              {highlightJson(line)}
                            </motion.span>
                          ),
                        )}
                        {visibleLines < RESPONSE_LINES.length && (
                          <motion.span
                            animate={{ opacity: [1, 0] }}
                            transition={{
                              duration: 0.5,
                              repeat: Infinity,
                              repeatType: 'reverse',
                            }}
                            className="inline-block h-4 w-1.5 translate-y-0.5 bg-primary"
                          />
                        )}
                      </code>
                    </pre>
                  )}
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

function highlightJson(line: string): React.ReactNode {
  return line.split(/("(?:[^"\\]|\\.)*")/).map((part, i) => {
    if (part.startsWith('"') && part.endsWith('"')) {
      if (line.includes(':') && line.indexOf(part) < line.indexOf(':')) {
        return (
          <span key={i} className="text-primary">
            {part}
          </span>
        );
      }
      return (
        <span key={i} className="text-emerald-400">
          {part}
        </span>
      );
    }
    const withNumbers = part.replace(/\b(\d+)\b/g, '___NUM_$1___');
    return withNumbers.split(/(___NUM_\d+___)/).map((seg, j) => {
      const numMatch = seg.match(/___NUM_(\d+)___/);
      if (numMatch) {
        return (
          <span key={`${i}-${j}`} className="text-amber-400">
            {numMatch[1]}
          </span>
        );
      }
      return <span key={`${i}-${j}`}>{seg}</span>;
    });
  });
}
