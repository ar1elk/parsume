import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { HOME_ENDPOINT, SUPPORT_EMAIL } from '@/lib/constants';

const LAST_UPDATED = 'March 15, 2026';

export default function AccessibilityPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <Link
          href={HOME_ENDPOINT}
          className="mb-8 inline-flex min-h-[44px] items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Back to home
        </Link>

        <h1 className="mb-2 text-3xl font-bold">Accessibility Statement</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="space-y-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Our Commitment
            </h2>
            <p>
              Cheetah-Res is committed to ensuring digital accessibility for
              people with disabilities. We are continually improving the user
              experience for everyone and applying the relevant accessibility
              standards.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Conformance Status
            </h2>
            <p>
              We aim to conform to the Web Content Accessibility Guidelines
              (WCAG) 2.1 Level AA and the Israeli Standard SI 5568. We regularly
              review and test our site to identify and fix accessibility
              barriers.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Measures Taken
            </h2>
            <ul className="list-inside list-disc space-y-2">
              <li>Semantic HTML structure throughout the site</li>
              <li>
                Keyboard navigable interface with visible focus indicators
              </li>
              <li>Skip-to-content link for screen reader users</li>
              <li>ARIA labels on interactive elements</li>
              <li>Sufficient color contrast ratios</li>
              <li>Responsive design for all screen sizes</li>
              <li>Minimum 44x44px touch targets on mobile</li>
              <li>Alt text on meaningful images</li>
              <li>Form labels associated with their inputs</li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Known Limitations
            </h2>
            <p>
              Despite our best efforts, some content may not yet be fully
              accessible. We are actively working to address any gaps. The code
              example component on our landing page may have limited screen
              reader support for syntax-highlighted code blocks.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Feedback
            </h2>
            <p>
              We welcome your feedback on the accessibility of Cheetah-Res. If
              you encounter accessibility barriers or have suggestions for
              improvement, please contact us at{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
              . We aim to respond to accessibility feedback within 5 business
              days.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Enforcement Procedure
            </h2>
            <p>
              In accordance with the Equal Rights for Persons with Disabilities
              Act (1998) and its amendments, including Amendment 19 regarding
              web accessibility, this site strives to comply with Israeli
              accessibility regulations. If you have a complaint regarding
              accessibility, please contact us first. If we do not adequately
              resolve your concern, you may contact the Commissioner for Equal
              Rights of Persons with Disabilities.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
