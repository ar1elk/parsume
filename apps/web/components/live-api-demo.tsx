'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useInView } from 'framer-motion';
import ScrollReveal from './scroll-reveal';

interface EndpointDemo {
  label: string;
  request: string;
  response: string[];
  statusTime: string;
}

const DEMOS: EndpointDemo[] = [
  {
    label: 'parse',
    request: `curl -X POST https://api.parsume.com/resume/parse \\
  -H "Authorization: Bearer parsume_k7x..." \\
  -F "resume=@resume.pdf"`,
    response: [
      '{',
      '  "personal_info": {',
      '    "full_name": "Jane Smith",',
      '    "email": "jane.smith@email.com",',
      '    "location": "San Francisco, CA"',
      '  },',
      '  "experience": [{',
      '    "company": "TechCorp Inc.",',
      '    "title": "Senior Software Engineer"',
      '  }],',
      '  "skills": {',
      '    "technical": ["Python", "TypeScript", "Go"]',
      '  },',
      '  "seniority_level": "senior",',
      '  "total_years_experience": 6',
      '}',
    ],
    statusTime: '200 OK — 1.2s',
  },
  {
    label: 'match',
    request: `curl -X POST https://api.parsume.com/resume/match \\
  -H "Authorization: Bearer parsume_k7x..." \\
  -F "resume=@resume.pdf" \\
  -F "job_description=Senior Go developer..."`,
    response: [
      '{',
      '  "overall_score": 87,',
      '  "verdict": "strong_match",',
      '  "breakdown": {',
      '    "skills": { "score": 92, "matched": ["Go", "Python"] },',
      '    "experience": { "score": 85, "notes": "6 yrs relevant" },',
      '    "education": { "score": 80 }',
      '  },',
      '  "strengths": ["Technical depth", "Leadership"],',
      '  "weaknesses": ["Missing Kubernetes"],',
      '  "recommendation": "Proceed to interview"',
      '}',
    ],
    statusTime: '200 OK — 1.8s',
  },
  {
    label: 'gaps',
    request: `curl -X POST https://api.parsume.com/resume/gaps \\
  -H "Authorization: Bearer parsume_k7x..." \\
  -F "resume=@resume.pdf" \\
  -F "job_description=Senior Go developer..."`,
    response: [
      '{',
      '  "total_gap_score": 75,',
      '  "critical_gaps": [{',
      '    "skill": "Kubernetes",',
      '    "importance": "required",',
      '    "candidate_level": "beginner",',
      '    "required_level": "advanced",',
      '    "how_to_bridge": "CKA certification course",',
      '    "estimated_time": "3 months"',
      '  }],',
      '  "overall_readiness": "1_3_months",',
      '  "action_plan": ["Learn Kubernetes", "Get CKA cert"]',
      '}',
    ],
    statusTime: '200 OK — 2.1s',
  },
  {
    label: 'score',
    request: `curl -X POST https://api.parsume.com/resume/score \\
  -H "Authorization: Bearer parsume_k7x..." \\
  -F "resume=@resume.pdf"`,
    response: [
      '{',
      '  "overall_score": 82,',
      '  "grade": "B",',
      '  "ats_friendly": true,',
      '  "section_scores": {',
      '    "contact_info": { "score": 95 },',
      '    "work_experience": { "score": 88 },',
      '    "skills": { "score": 75, "issues": ["Missing keywords"] }',
      '  },',
      '  "improvements": [{',
      '    "priority": "high",',
      '    "suggestion": "Add quantified achievements"',
      '  }],',
      '  "estimated_ats_pass_rate": 85',
      '}',
    ],
    statusTime: '200 OK — 1.4s',
  },
];

const TAB_COLORS: Record<string, string> = {
  parse: 'text-sky-400',
  match: 'text-emerald-400',
  gaps: 'text-rose-400',
  score: 'text-amber-400',
};

const LINE_DELAY_MS = 50;
const CHAR_DELAY_MS = 15;
const PAUSE_AFTER_TYPE_MS = 500;

export default function LiveApiDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-100px' });
  const [activeTab, setActiveTab] = useState(0);
  const [typedChars, setTypedChars] = useState(0);
  const [visibleLines, setVisibleLines] = useState(0);
  const [showResponse, setShowResponse] = useState(false);
  const responseRef = useRef<HTMLDivElement>(null);

  const demo = DEMOS[activeTab];
  const requestDone = typedChars >= demo.request.length;
  const responseDone = visibleLines >= demo.response.length;

  const resetAnimation = useCallback(() => {
    setTypedChars(0);
    setVisibleLines(0);
    setShowResponse(false);
  }, []);

  function handleTabChange(index: number) {
    if (index === activeTab) return;
    setActiveTab(index);
    resetAnimation();
  }

  // Type request
  useEffect(() => {
    if (!isInView) return;
    if (typedChars >= demo.request.length) return;

    const timer = setTimeout(() => {
      setTypedChars((prev) => prev + 1);
    }, CHAR_DELAY_MS);

    return () => clearTimeout(timer);
  }, [isInView, typedChars, demo.request.length]);

  // Start response after typing
  useEffect(() => {
    if (!requestDone) return;

    const timer = setTimeout(() => {
      setShowResponse(true);
    }, PAUSE_AFTER_TYPE_MS);

    return () => clearTimeout(timer);
  }, [requestDone]);

  // Stream response lines
  useEffect(() => {
    if (!showResponse) return;
    if (visibleLines >= demo.response.length) return;

    const timer = setTimeout(() => {
      setVisibleLines((prev) => prev + 1);
      responseRef.current?.scrollTo({
        top: responseRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }, LINE_DELAY_MS);

    return () => clearTimeout(timer);
  }, [showResponse, visibleLines, demo.response.length]);

  return (
    <section id="demo" className="py-24 md:py-32" ref={ref}>
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              See it in action
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Four endpoints. Structured JSON in seconds.
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.2}>
          <div className="mx-auto mt-12 max-w-4xl">
            {/* Endpoint tabs */}
            <div className="mb-4 flex gap-2">
              {DEMOS.map((d, i) => (
                <button
                  key={d.label}
                  onClick={() => handleTabChange(i)}
                  className={`rounded-md px-4 py-2 font-mono text-sm font-medium transition-colors ${
                    i === activeTab
                      ? `bg-card border border-border ${TAB_COLORS[d.label]}`
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  /{d.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {/* Request panel */}
              <div className="overflow-hidden rounded-lg border border-border bg-card">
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
                      {demo.request.slice(0, typedChars)}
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
              </div>

              {/* Response panel */}
              <div
                className={`overflow-hidden rounded-lg border bg-card transition-colors duration-500 ${
                  showResponse && !responseDone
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
                      {demo.statusTime}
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
                        {requestDone
                          ? 'Processing resume...'
                          : 'Waiting for request...'}
                      </motion.div>
                    </div>
                  )}
                  {showResponse && (
                    <pre className="text-sm leading-relaxed">
                      <code>
                        {demo.response.slice(0, visibleLines).map((line, i) => (
                          <motion.span
                            key={i}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.15 }}
                            className="block"
                          >
                            {highlightJson(line)}
                          </motion.span>
                        ))}
                        {!responseDone && (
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
