import { Check } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"

const plans = [
  {
    name: "Trial",
    price: "$0",
    period: "no credit card",
    description: "Perfect for testing and evaluation",
    features: [
      "20 requests",
      "14 days expiry",
      "Full AI (Claude Haiku)",
      "Email verification required",
      "All 4 endpoints"
    ],
    cta: "Start Free Trial",
    popular: false
  },
  {
    name: "Basic",
    price: "$19",
    period: "/month",
    description: "For small teams and startups",
    features: [
      "500 requests/month",
      "Full AI (Claude Haiku)",
      "All 4 endpoints",
      "Email support",
      "Standard rate limits"
    ],
    cta: "Get Started",
    popular: false
  },
  {
    name: "Pro",
    price: "$49",
    period: "/month",
    description: "For growing businesses",
    features: [
      "2,000 requests/month",
      "Full AI (Claude Haiku)",
      "All 4 endpoints",
      "Priority support",
      "Higher rate limits"
    ],
    cta: "Get Started",
    popular: true
  }
]

export function Pricing() {
  return (
    <section id="pricing" className="border-y border-border bg-secondary/30 py-24 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Start free, scale as you grow
          </p>
        </div>
        
        <div className="mx-auto mt-16 grid max-w-5xl gap-8 md:grid-cols-3">
          {plans.map((plan) => (
            <Card 
              key={plan.name} 
              className={`relative flex flex-col ${
                plan.popular 
                  ? "border-primary bg-card shadow-lg shadow-primary/10" 
                  : "border-border bg-card"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <span className="rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                    Most Popular
                  </span>
                </div>
              )}
              
              <CardHeader className="text-center">
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="mt-4">
                  <span className="text-4xl font-bold">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </CardHeader>
              
              <CardContent className="flex-1">
                <ul className="space-y-3">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-3">
                      <Check className="h-4 w-4 shrink-0 text-primary" />
                      <span className="text-sm text-muted-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              
              <CardFooter>
                <Button 
                  className="w-full" 
                  variant={plan.popular ? "default" : "outline"}
                >
                  {plan.cta}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
        
        <p className="mt-12 text-center text-sm text-muted-foreground">
          Need more volume? <a href="#" className="text-primary hover:underline">Contact us</a> for enterprise pricing.
        </p>
      </div>
    </section>
  )
}
