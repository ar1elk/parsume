import { FileText, Target, TrendingUp, BarChart3 } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import ScrollReveal from './scroll-reveal';

const features = [
  {
    icon: FileText,
    title: 'Resume to JSON in seconds',
    description:
      'Upload a PDF or DOCX, get back structured JSON with contact info, experience, education, and skills. No regex. No custom parsers. Just clean data.',
    endpoint: '/resume/parse',
  },
  {
    icon: Target,
    title: 'Rank candidates instantly',
    description:
      'Match resumes against job descriptions and get a compatibility score with detailed breakdowns. Cut screening time from hours to seconds.',
    endpoint: '/resume/match',
  },
  {
    icon: TrendingUp,
    title: 'Find the gaps before you hire',
    description:
      'See exactly which skills a candidate is missing, how long each gap takes to close, and get a prioritized action plan.',
    endpoint: '/resume/gaps',
  },
  {
    icon: BarChart3,
    title: 'Score ATS compatibility',
    description:
      'Know if a resume will pass ATS filters before submission. Get section-by-section scores and actionable improvement tips.',
    endpoint: '/resume/score',
  },
];

export default function Features() {
  return (
    <section id="features" className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Replace weeks of development with one API call
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Four endpoints that handle the hard parts of resume intelligence
              so you can focus on building your product
            </p>
          </div>
        </ScrollReveal>

        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, i) => (
            <ScrollReveal key={feature.title} delay={i * 0.1}>
              <Card className="group relative h-full overflow-hidden border-border bg-card transition-colors hover:border-primary/50">
                <CardHeader>
                  <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <feature.icon aria-hidden="true" className="h-6 w-6" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                  <code className="font-mono text-xs text-muted-foreground">
                    {feature.endpoint}
                  </code>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-sm leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
