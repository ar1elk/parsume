import { FileText, Target, TrendingUp, BarChart3 } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const features = [
  {
    icon: FileText,
    title: "Parse Resume",
    description: "Extract structured data from resumes in any format. Names, emails, experience, education, skills — all in clean JSON.",
    endpoint: "/v1/resume/parse"
  },
  {
    icon: Target,
    title: "Match to Job",
    description: "Compare candidate profiles against job descriptions. Get a match score with detailed reasoning and compatibility breakdown.",
    endpoint: "/v1/resume/match"
  },
  {
    icon: TrendingUp,
    title: "Skill Gap Analysis",
    description: "Identify missing skills and experience gaps. Get actionable recommendations for candidate development paths.",
    endpoint: "/v1/resume/skill-gap"
  },
  {
    icon: BarChart3,
    title: "ATS Score",
    description: "Evaluate how well a resume performs against ATS systems. Optimize formatting, keywords, and structure.",
    endpoint: "/v1/resume/ats-score"
  }
]

export function Features() {
  return (
    <section id="features" className="py-24 md:py-32">
      <div className="container mx-auto px-4">
        <div className="text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
            Four powerful endpoints
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Everything you need to build intelligent recruitment software
          </p>
        </div>
        
        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {features.map((feature) => (
            <Card key={feature.title} className="group relative overflow-hidden border-border bg-card transition-colors hover:border-primary/50">
              <CardHeader>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <feature.icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-xl">{feature.title}</CardTitle>
                <code className="text-xs font-mono text-muted-foreground">{feature.endpoint}</code>
              </CardHeader>
              <CardContent>
                <CardDescription className="text-sm leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
