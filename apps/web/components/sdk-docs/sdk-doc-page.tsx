import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ENDPOINTS } from '@/app/docs/constants';
import { PROTECTED_ROUTES } from '@/lib/constants';
import SdkSidebar from './sdk-sidebar';
import CodeBlock from './code-block';
import type { SdkPageProps } from './types';

const ENDPOINT_EXAMPLES = [
  { id: 'parse', exampleKey: 'parseExample' },
  { id: 'match', exampleKey: 'matchExample' },
  { id: 'gaps', exampleKey: 'gapsExample' },
  { id: 'score', exampleKey: 'scoreExample' },
] as const;

export default function SdkDocPage({
  sdkName,
  packageName,
  installCommand,
  setupExample,
  parseExample,
  matchExample,
  gapsExample,
  scoreExample,
  errorHandlingExample,
  fileInputExample,
  asyncExample,
}: SdkPageProps) {
  const examples: Record<string, string> = {
    parseExample,
    matchExample,
    gapsExample,
    scoreExample,
  };

  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-6xl px-4 py-12">
        <div className="flex flex-col gap-10 lg:flex-row">
          <aside className="w-full shrink-0 lg:sticky lg:top-8 lg:w-56 lg:self-start">
            <SdkSidebar activeSdk={sdkName} hasAsync={!!asyncExample} />
          </aside>

          <div className="min-w-0 flex-1 space-y-12">
            <div>
              <h1 className="text-3xl font-bold">{sdkName} SDK</h1>
              <p className="mt-2 text-lg text-muted-foreground">
                Official {sdkName} client for the Parsume resume analysis API.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Package:{' '}
                <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                  {packageName}
                </code>
              </p>
            </div>

            <section id="installation">
              <h2 className="mb-4 text-xl font-semibold">Installation</h2>
              <CodeBlock code={installCommand} />
            </section>

            <section id="setup">
              <h2 className="mb-4 text-xl font-semibold">Setup</h2>
              <p className="mb-4 text-muted-foreground">
                Initialize the client with your API key. Get your key from the{' '}
                <a
                  href={PROTECTED_ROUTES.DASHBOARD}
                  className="text-primary underline underline-offset-4"
                >
                  dashboard
                </a>{' '}
                after purchasing the starter pack.
              </p>
              <CodeBlock code={setupExample} />
            </section>

            <section id="endpoints" className="space-y-8">
              <h2 className="text-xl font-semibold">Endpoints</h2>

              {ENDPOINT_EXAMPLES.map(({ id, exampleKey }, i) => {
                const endpoint = ENDPOINTS[i];
                return (
                  <Card key={id} id={id}>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary">
                          {endpoint.method}
                        </span>
                        {endpoint.path}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {endpoint.description}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <CodeBlock code={examples[exampleKey]} />
                    </CardContent>
                  </Card>
                );
              })}
            </section>

            <section id="file-inputs">
              <h2 className="mb-4 text-xl font-semibold">File inputs</h2>
              <p className="mb-4 text-muted-foreground">
                All endpoints accept PDF and DOCX files. The SDK supports
                multiple ways to provide file input.
              </p>
              <CodeBlock code={fileInputExample} />
            </section>

            {asyncExample && (
              <section id="async">
                <h2 className="mb-4 text-xl font-semibold">Async usage</h2>
                <p className="mb-4 text-muted-foreground">
                  For async/concurrent workflows, use the async client to run
                  multiple analyses in parallel.
                </p>
                <CodeBlock code={asyncExample} />
              </section>
            )}

            <section id="error-handling">
              <h2 className="mb-4 text-xl font-semibold">Error handling</h2>
              <p className="mb-4 text-muted-foreground">
                The SDK throws typed errors for API failures. Catch them to
                handle rate limits, validation errors, and auth issues.
              </p>
              <CodeBlock code={errorHandlingExample} />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
