import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, ExternalLink, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { AUTH_ROUTES, HOME_ENDPOINT } from '@/lib/constants';
import {
  SWAGGER_URL,
  ENDPOINTS,
  NODE_INSTALL,
  PYTHON_INSTALL,
  NODE_EXAMPLE,
  PYTHON_EXAMPLE,
  SDK_NAV,
} from './constants';
import { RESPONSE_SHAPES } from './response-shapes';

export const metadata: Metadata = {
  title: 'API Quickstart - Parsume',
  description:
    'Get up and running with the Parsume resume analysis API in under 5 minutes.',
};

export default function DocsPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-4xl px-4 py-12">
        <Link
          href={HOME_ENDPOINT}
          className="mb-8 inline-flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to home
        </Link>

        <div className="mb-12">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
              <Terminal
                aria-hidden="true"
                className="h-5 w-5 text-primary-foreground"
              />
            </div>
            <h1 className="text-3xl font-bold">API Quickstart</h1>
          </div>
          <p className="text-lg text-muted-foreground">
            Get up and running with Parsume in under 5 minutes.
          </p>
        </div>

        <div className="space-y-12">
          <section>
            <h2 className="mb-4 text-xl font-semibold">1. Install the SDK</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Node.js</CardTitle>
                </CardHeader>
                <CardContent>
                  <code className="block overflow-x-auto rounded bg-muted p-3 font-mono text-sm">
                    {NODE_INSTALL}
                  </code>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Python</CardTitle>
                </CardHeader>
                <CardContent>
                  <code className="block overflow-x-auto rounded bg-muted p-3 font-mono text-sm">
                    {PYTHON_INSTALL}
                  </code>
                </CardContent>
              </Card>
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-xl font-semibold">2. Get your API key</h2>
            <p className="mb-4 text-muted-foreground">
              Sign up and purchase the $5 starter pack to generate your API key
              from the dashboard. Includes 50 API requests to get started.
            </p>
            <Button asChild>
              <Link href={AUTH_ROUTES.SIGNUP}>Get your API key</Link>
            </Button>
          </section>

          <section id="examples">
            <h2 className="mb-4 text-xl font-semibold">
              3. Make your first request
            </h2>
            <div className="space-y-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Node.js</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="overflow-x-auto rounded bg-muted p-4 font-mono text-sm leading-relaxed">
                    {NODE_EXAMPLE}
                  </pre>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Python</CardTitle>
                </CardHeader>
                <CardContent>
                  <pre className="overflow-x-auto rounded bg-muted p-4 font-mono text-sm leading-relaxed">
                    {PYTHON_EXAMPLE}
                  </pre>
                </CardContent>
              </Card>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              See the full SDK documentation for all endpoints and advanced
              usage:{' '}
              {SDK_NAV.map((sdk, i) => (
                <span key={sdk.href}>
                  {i > 0 && ', '}
                  <Link
                    href={sdk.href}
                    className="text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    {sdk.label}
                  </Link>
                </span>
              ))}
            </p>
          </section>

          <section id="api-reference">
            <h2 className="mb-4 text-xl font-semibold">4. API Endpoints</h2>
            <p className="mb-4 text-muted-foreground">
              All endpoints accept{' '}
              <code className="text-sm">multipart/form-data</code> with a{' '}
              <code className="text-sm">resume</code> file field (PDF or DOCX).
              The <code className="text-sm">match</code> and{' '}
              <code className="text-sm">gaps</code> endpoints also require a{' '}
              <code className="text-sm">job_description</code> field.
            </p>
            <div className="space-y-4">
              {ENDPOINTS.map((endpoint) => (
                <Card key={endpoint.path} id={endpoint.id}>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary">
                        {endpoint.method}
                      </span>
                      <span className="font-mono">{endpoint.path}</span>
                    </CardTitle>
                    <CardDescription>{endpoint.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
                        <ChevronRight
                          aria-hidden="true"
                          className="h-4 w-4 transition-transform group-open:rotate-90"
                        />
                        Response shape
                      </summary>
                      <pre className="mt-2 overflow-x-auto rounded bg-muted p-4 font-mono text-xs leading-relaxed">
                        {RESPONSE_SHAPES[endpoint.id]}
                      </pre>
                    </details>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-6">
              <Button variant="outline" asChild>
                <a
                  href={SWAGGER_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gap-2"
                >
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  Explore Full API Reference
                </a>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
