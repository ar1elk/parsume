import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

const faqs = [
  {
    question: "What file formats do you support?",
    answer: "We support PDF, DOCX, DOC, RTF, and plain text files. Our parser automatically detects the format and handles conversion internally."
  },
  {
    question: "How accurate is the resume parsing?",
    answer: "Our AI-powered parser achieves 95%+ accuracy on standard resume formats. We use Claude Haiku for intelligent extraction that understands context, not just pattern matching."
  },
  {
    question: "What's the maximum file size?",
    answer: "We accept files up to 10MB. Most resumes are well under 1MB, so this should cover virtually all use cases including those with embedded images."
  },
  {
    question: "Do you store the resume data?",
    answer: "We process resumes in memory and do not store any document content after processing. API responses are logged for debugging purposes and automatically deleted after 30 days."
  },
  {
    question: "What happens if I exceed my request limit?",
    answer: "You'll receive a 429 rate limit error. You can upgrade your plan anytime, and the new limits apply immediately. We also offer burst capacity for occasional spikes."
  },
  {
    question: "Can I test the API before committing?",
    answer: "Yes! Our Trial plan gives you 20 free requests over 14 days with full access to all endpoints. No credit card required."
  },
  {
    question: "How fast are the API responses?",
    answer: "Typical response times are 1-3 seconds for parsing, depending on resume length. The match and skill-gap endpoints may take slightly longer for complex comparisons."
  },
  {
    question: "Do you offer SDKs or client libraries?",
    answer: "We provide official SDKs for JavaScript/TypeScript, Python, and Ruby. Community-maintained libraries are available for Go, PHP, and other languages."
  }
]

export function FAQ() {
  return (
    <section id="faq" className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Frequently asked questions
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Everything you need to know about the API
          </p>
        </div>
        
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
      </div>
    </section>
  )
}
