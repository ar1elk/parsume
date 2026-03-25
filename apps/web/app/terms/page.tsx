import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { HOME_ENDPOINT, SUPPORT_EMAIL } from '@/lib/constants';

const LAST_UPDATED = 'March 15, 2026';

export default function TermsPage() {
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

        <h1 className="mb-2 text-3xl font-bold">Terms of Service</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="space-y-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Acceptance of Terms
            </h2>
            <p>
              By accessing or using the Cheetah-Res API, you agree to be bound
              by these terms. If you do not agree, do not use the service.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Use of the Service
            </h2>
            <p>
              Cheetah-Res provides an AI-powered resume analysis API. You may
              use the API in accordance with your plan limits. Abuse, reverse
              engineering, or unauthorized resale of the service is prohibited.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              AI Processing Disclaimer
            </h2>
            <p>
              Cheetah-Res uses artificial intelligence (Anthropic&apos;s Claude)
              to analyze resume content. You acknowledge and agree that:
            </p>
            <ul className="mt-3 list-inside list-disc space-y-2">
              <li>
                AI-generated results (parsing, matching, gap analysis, scoring)
                are automated outputs and may contain errors or inaccuracies.
              </li>
              <li>
                Results should not be used as the sole basis for employment
                decisions.
              </li>
              <li>
                You are responsible for reviewing and verifying all AI-generated
                output before relying on it.
              </li>
              <li>
                We do not guarantee the accuracy, completeness, or fitness of AI
                outputs for any particular purpose.
              </li>
              <li>
                Applicable laws, including the EU AI Act and US state AI
                employment laws, may impose obligations on you when using AI
                outputs in hiring decisions. Compliance is your responsibility.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Data Processing
            </h2>
            <p>
              When you submit resumes to the Cheetah-Res API, you represent and
              warrant that:
            </p>
            <ul className="mt-3 list-inside list-disc space-y-2">
              <li>
                You have obtained all necessary consents from the resume owner
                to submit their data for AI-powered analysis.
              </li>
              <li>
                You are the data controller (as defined under GDPR) for any
                personal data contained in resumes you submit.
              </li>
              <li>Cheetah-Res acts as a data processor on your behalf.</li>
              <li>
                You will not submit resumes containing data of individuals under
                the age of 16.
              </li>
            </ul>
            <p className="mt-3">
              For enterprise customers requiring a formal Data Processing
              Agreement (DPA), contact{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              API Keys &amp; Security
            </h2>
            <p>
              You are responsible for keeping your API keys secure. Do not share
              your keys publicly. We reserve the right to revoke keys that are
              compromised or used in violation of these terms.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              API Usage Limits &amp; Fair Use
            </h2>
            <p>
              Each plan includes a request allowance as described on our pricing
              page. Usage beyond your plan&apos;s allowance will incur overage
              charges billed per request.
            </p>
            <p className="mt-3">We reserve the right to:</p>
            <ul className="mt-2 list-inside list-disc space-y-2">
              <li>
                Throttle or suspend access if we detect abusive or anomalous
                usage patterns.
              </li>
              <li>
                Revoke API keys used in violation of these terms without prior
                notice.
              </li>
              <li>
                Modify plan limits with 30 days&apos; notice to existing
                subscribers.
              </li>
            </ul>
            <p className="mt-3">
              &quot;Abusive usage&quot; includes but is not limited to:
              automated scraping, submitting intentionally malformed data to
              probe for vulnerabilities, reselling API access, or circumventing
              rate limits through multiple accounts.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Intellectual Property
            </h2>
            <p>
              All rights, title, and interest in the Cheetah-Res service,
              including its API, documentation, algorithms, and branding, remain
              our exclusive property. You retain all rights to the resumes and
              job descriptions you submit. By using the API, you grant us a
              limited, temporary license to process your submitted content
              solely for the purpose of delivering the API response. This
              license terminates immediately upon delivery of the response.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Billing &amp; Refunds
            </h2>
            <p>
              All purchases are final and non-refundable, except as required by
              applicable law. The $5 Starter Pack (50 requests) allows you to
              fully evaluate the API before committing to a subscription. By
              purchasing a subscription, you acknowledge that you have evaluated
              the service and agree that subscription fees are non-refundable.
            </p>
            <p className="mt-3">
              Subscription plans are billed monthly. You may cancel at any time
              through your dashboard. Cancellation takes effect at the end of
              your current billing period.
            </p>
            <p className="mt-3">
              This service is intended for use by businesses and developers. By
              creating an account, you represent that you are acting in a
              business or professional capacity.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Termination
            </h2>
            <p>
              You may cancel your subscription at any time through your
              dashboard or by contacting{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
              . Cancellation takes effect at the end of your current billing
              period.
            </p>
            <p className="mt-3">
              We may suspend or terminate your account immediately if you
              violate these terms, use the service for illegal purposes, fail to
              pay applicable fees, or engage in abusive usage. Upon termination,
              your API keys will be revoked. Account data will be retained for
              30 days to allow for reactivation, after which it will be
              permanently deleted.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Limitation of Liability
            </h2>
            <p>
              Cheetah-Res is provided &quot;as is&quot; without warranty. We are
              not liable for any damages arising from the use of the service,
              including but not limited to inaccurate resume parsing results.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Indemnification
            </h2>
            <p>
              You agree to indemnify and hold harmless Cheetah-Res, its
              officers, directors, and employees from any claims, damages, or
              expenses (including reasonable attorney fees) arising from your
              use of the service, your violation of these terms, your violation
              of any third-party rights including the privacy rights of
              individuals whose resumes you submit, or your use of AI-generated
              outputs in a manner that violates applicable law.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Governing Law
            </h2>
            <p>
              These terms are governed by and construed in accordance with the
              laws of the State of Israel, without regard to its conflict of law
              principles. Any dispute arising from these terms or your use of
              the service shall be resolved in the competent courts of Israel.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Changes to These Terms
            </h2>
            <p>
              We may update these terms from time to time. If we make material
              changes, we will notify you by email at least 30 days before the
              changes take effect. Your continued use of the service after the
              effective date constitutes acceptance of the updated terms.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Severability
            </h2>
            <p>
              If any provision of these terms is held to be unenforceable, the
              remaining provisions will continue in full force and effect.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Entire Agreement
            </h2>
            <p>
              These terms, together with our{' '}
              <Link href="/privacy" className="text-primary hover:underline">
                Privacy Policy
              </Link>
              , constitute the entire agreement between you and Cheetah-Res
              regarding the service and supersede all prior agreements.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Contact
            </h2>
            <p>
              For questions about these terms, contact us at{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
