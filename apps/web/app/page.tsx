import { createClient } from '@/lib/supabase/server';
import Header from '@/components/header';
import Hero from '@/components/hero';
import Features from '@/components/features';
import HowItWorks from '@/components/how-it-works';
import CodeExample from '@/components/code-example';
import Pricing from '@/components/pricing';
import FAQ from '@/components/faq';
import Footer from '@/components/footer';

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user} />
      <main id="main-content" className="flex-1">
        <Hero user={user} />
        <Features />
        <HowItWorks />
        <CodeExample />
        <Pricing user={user} />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
