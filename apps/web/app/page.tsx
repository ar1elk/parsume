import { createClient } from '@/lib/supabase/server';
import { getUsage } from '@/lib/api-server';
import Header from '@/components/header';
import Hero from '@/components/hero';
import Features from '@/components/features';
import HowItWorks from '@/components/how-it-works';
import LiveApiDemo from '@/components/live-api-demo';
import LiveEventsFeed from '@/components/live-events-feed';
import CodeExample from '@/components/code-example';
import Pricing from '@/components/pricing';
import FAQ from '@/components/faq';
import Footer from '@/components/footer';

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentPlanTier: string | undefined;
  if (user) {
    try {
      const usage = await getUsage();
      currentPlanTier = usage.plan;
    } catch {
      // API unavailable — pricing buttons fall back to generic labels
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} />
      <main id="main-content" className="flex-1">
        <Hero user={user} />
        <LiveApiDemo />
        <Features />
        <HowItWorks />
        <LiveEventsFeed />
        <CodeExample />
        <Pricing user={user} currentPlanTier={currentPlanTier} />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
