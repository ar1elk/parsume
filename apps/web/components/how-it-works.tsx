import { Upload, Terminal, FileJson } from 'lucide-react';
import ScrollReveal from './scroll-reveal';

const steps = [
  {
    icon: Upload,
    step: '01',
    title: 'Upload Resume',
    description:
      'Send a PDF or DOCX resume to our API. We handle all the format conversion automatically.',
  },
  {
    icon: Terminal,
    step: '02',
    title: 'Call the API',
    description:
      'Make a simple POST request with your API key. Choose which endpoint fits your use case.',
  },
  {
    icon: FileJson,
    step: '03',
    title: 'Get Structured JSON',
    description:
      'Receive clean, structured data ready to use in your application. No parsing headaches.',
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-y border-border bg-secondary/30 py-24 md:py-32"
    >
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              How it works
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Three simple steps to intelligent resume processing
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-16 grid gap-8 md:grid-cols-3">
          {steps.map((step, index) => (
            <ScrollReveal key={step.title} delay={index * 0.15}>
              <div className="relative flex flex-col items-center text-center">
                {/* Connector line */}
                {index < steps.length - 1 && (
                  <div className="absolute left-1/2 top-12 hidden h-px w-full bg-gradient-to-r from-border via-primary/50 to-border md:block" />
                )}

                {/* Icon container */}
                <div className="relative z-10 flex h-24 w-24 items-center justify-center rounded-2xl border border-border bg-card">
                  <step.icon
                    aria-hidden="true"
                    className="h-10 w-10 text-primary"
                  />
                  <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">
                    {index + 1}
                  </span>
                </div>

                <h3 className="mt-6 text-xl font-semibold">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.description}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
