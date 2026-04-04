import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import ScrollReveal from './scroll-reveal';

const faqs = [
  {
    question: 'What file formats do you support?',
    answer:
      'We support PDF and DOCX files. Our parser automatically detects the format and extracts the text internally.',
  },
  {
    question: 'How accurate is the resume parsing?',
    answer:
      'Our AI-powered parser uses intelligent extraction that understands context, not just pattern matching. It handles standard resume layouts reliably. Non-standard formats (infographics, multi-column PDFs) may have lower accuracy.',
  },
  {
    question: "What's the maximum file size?",
    answer:
      'We accept files up to 10MB. Most resumes are well under 1MB, so this should cover virtually all use cases including those with embedded images.',
  },
  {
    question: 'Do you store the resume data?',
    answer:
      'We process resumes in memory and do not store any document content after processing.',
  },
  {
    question: 'What happens if I exceed my request limit?',
    answer:
      'For the Starter Pack, requests stop once all 50 are used. For subscription plans, overage requests are deducted from a prepaid wallet balance. When your balance runs out, overage requests are paused until you top up.',
  },
  {
    question: 'Can I test the API before committing to a subscription?',
    answer:
      "Yes! Our $5 Starter Pack gives you 50 API requests with full access to all 4 endpoints. No subscription, no expiration. It's the easiest way to evaluate the API before committing to a monthly plan.",
  },
  {
    question: 'How fast are the API responses?',
    answer:
      'Response times depend on the resume length and the endpoint used. The match and skill-gap endpoints may take longer for complex comparisons.',
  },
  {
    question: 'Do you offer SDKs or client libraries?',
    answer:
      'Yes. We offer official SDKs for Node.js (@parsume/sdk) and Python (parsume), plus a standard REST API that works with any HTTP client.',
  },
];

export default function FAQ() {
  return (
    <section id="faq" className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <ScrollReveal>
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              Frequently asked questions
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Everything you need to know about the API
            </p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.15}>
          <div className="mx-auto mt-12 max-w-3xl">
            <Accordion type="single" collapsible className="w-full">
              {faqs.map((faq, index) => (
                <AccordionItem key={index} value={`item-${index}`}>
                  <AccordionTrigger className="text-left">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
