import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { HOME_ENDPOINT, SUPPORT_EMAIL } from '@/lib/constants';

const LAST_UPDATED = 'March 15, 2026';

export default function PrivacyPage() {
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

        <h1 className="mb-2 text-3xl font-bold">Privacy Policy</h1>
        <p className="mb-8 text-sm text-muted-foreground">
          Last updated: {LAST_UPDATED}
        </p>

        <div className="space-y-8 text-muted-foreground">
          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Data We Collect
            </h2>
            <p>
              When you use Cheetah-Res, we collect your email address for
              account creation. Resumes uploaded via the API are processed in
              real-time and are not persistently stored by Cheetah-Res after
              processing is complete. Note that our AI provider (Anthropic) may
              temporarily retain API inputs for up to 30 days for trust and
              safety purposes, in accordance with their data retention policy.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              How We Use Your Data
            </h2>
            <p>
              We use your email address to manage your account, send
              transactional emails (password resets, billing), and communicate
              service updates. We do not sell your data to third parties.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Legal Basis for Processing (GDPR)
            </h2>
            <ul className="list-inside list-disc space-y-2">
              <li>
                <strong>Contract Performance</strong> — Processing your email,
                account data, and payment information is necessary to provide
                the Cheetah-Res service you subscribed to.
              </li>
              <li>
                <strong>Legitimate Interests</strong> — We process API usage
                logs and analytics to maintain service quality, prevent abuse,
                and improve our product.
              </li>
              <li>
                <strong>Legal Obligation</strong> — We retain billing records as
                required by tax and financial regulations.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Third-Party Service Providers
            </h2>
            <p className="mb-3">
              We use the following third-party services to operate Cheetah-Res.
              Each processes personal data on our behalf:
            </p>
            <ul className="list-inside list-disc space-y-2">
              <li>
                <strong>Anthropic</strong> (San Francisco, CA) — AI processing.
                Resume content is sent to Anthropic&apos;s Claude API for
                analysis. Anthropic&apos;s API usage policy states that data
                submitted via the API is not used to train models.
              </li>
              <li>
                <strong>Supabase</strong> (San Francisco, CA) — Database and
                authentication. Stores your email address, hashed password, and
                API key metadata.
              </li>
              <li>
                <strong>Stripe</strong> (San Francisco, CA) — Payment
                processing. Processes your credit card and billing information.
                We do not store your full card number.
              </li>
              <li>
                <strong>Vercel</strong> (San Francisco, CA) — Hosting and CDN.
                Serves the marketing site and dashboard. May collect IP
                addresses and basic analytics.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Data Retention
            </h2>
            <ul className="list-inside list-disc space-y-2">
              <li>
                <strong>Resume content</strong> — Processed in memory and
                discarded immediately after the API response is returned. Not
                written to disk or any persistent storage.
              </li>
              <li>
                <strong>Account data</strong> (email, API key metadata) —
                Retained for the lifetime of your account plus 30 days after
                deletion.
              </li>
              <li>
                <strong>Usage logs</strong> (request timestamps, endpoint,
                response status) — Retained for 12 months for billing and abuse
                prevention.
              </li>
              <li>
                <strong>Billing records</strong> — Retained for 7 years as
                required by tax regulations. Payment details are stored by
                Stripe, not by us.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Your Rights (EEA/UK Residents)
            </h2>
            <p className="mb-3">
              Under the General Data Protection Regulation (GDPR), you have the
              following rights:
            </p>
            <ul className="list-inside list-disc space-y-2">
              <li>Right of Access — Request a copy of your personal data.</li>
              <li>
                Right to Rectification — Request correction of inaccurate data.
              </li>
              <li>
                Right to Erasure — Request deletion of your account and data.
              </li>
              <li>
                Right to Restrict Processing — Limit how we use your data.
              </li>
              <li>
                Right to Data Portability — Receive your data in a structured,
                machine-readable format.
              </li>
              <li>
                Right to Object — Object to processing based on legitimate
                interests.
              </li>
              <li>
                Right to Withdraw Consent — Where processing is based on
                consent, you may withdraw it at any time.
              </li>
            </ul>
            <p className="mt-3">
              To exercise any of these rights, email{' '}
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="text-primary hover:underline"
              >
                {SUPPORT_EMAIL}
              </a>
              . We will respond within 30 days.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              California Privacy Rights (CCPA/CPRA)
            </h2>
            <p className="mb-3">
              If you are a California resident, you have the right to:
            </p>
            <ul className="list-inside list-disc space-y-2">
              <li>
                Know what personal information we collect, use, and disclose
              </li>
              <li>Request deletion of your personal information</li>
              <li>
                Opt out of the &quot;sale&quot; or &quot;sharing&quot; of
                personal information (we do not sell or share personal
                information)
              </li>
              <li>Non-discrimination for exercising your privacy rights</li>
            </ul>
            <p className="mt-3">
              To submit a CCPA request, email{' '}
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
              Analytics
            </h2>
            <p>
              We use Vercel Analytics to collect anonymous, aggregated usage
              data about our marketing site. Vercel Analytics does not use
              cookies and does not collect personally identifiable information.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Children&apos;s Privacy
            </h2>
            <p>
              Cheetah-Res is not intended for use by individuals under the age
              of 16. We do not knowingly collect personal information from
              children. If you believe a child has provided us with personal
              data, contact{' '}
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
              Data Breach Notification
            </h2>
            <p>
              In the event of a data breach affecting your personal information,
              we will notify affected users via email within 72 hours of
              becoming aware of the breach, as required by GDPR Article 33. We
              will also notify the relevant supervisory authority where required
              by law.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              International Data Transfers
            </h2>
            <p>
              Your data is processed in the United States. If you are located
              outside the United States, your data will be transferred to and
              processed in the United States. For transfers of personal data
              from the EEA/UK, we rely on Standard Contractual Clauses (SCCs) as
              approved by the European Commission.
            </p>
          </section>

          <section>
            <h2 className="mb-3 text-xl font-semibold text-foreground">
              Contact
            </h2>
            <p>
              For privacy-related inquiries, contact us at{' '}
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
