/**
 * Wire-level JSON response shapes for each /resume/* endpoint.
 * Shared across all SDKs (Node, Python, Go) since they all decode the same API responses.
 * Values are illustrative — enum fields show all possible values in `|`-separated comments.
 */

export const PARSE_RESPONSE_SHAPE = `{
  "personal_info": {
    "full_name": "Jane Doe",
    "email": "jane@example.com",
    "phone": "+1-555-123-4567",
    "location": "San Francisco, CA",
    "linkedin": "linkedin.com/in/janedoe",
    "github": "github.com/janedoe",
    "website": "janedoe.dev",
    "portfolio": null
  },
  "summary": "Senior full-stack engineer with 8 years of experience...",
  "experience": [
    {
      "company": "Acme Corp",
      "title": "Senior Software Engineer",
      "location": "Remote",
      "start_date": "2021-03",
      "end_date": null,
      "is_current": true,
      "description": "Led the platform team building payment infrastructure.",
      "achievements": ["Reduced API latency by 40%", "Mentored 5 engineers"],
      "technologies": ["TypeScript", "Node.js", "PostgreSQL"]
    }
  ],
  "education": [
    {
      "institution": "UC Berkeley",
      "degree": "BS",
      "field_of_study": "Computer Science",
      "start_date": "2014",
      "end_date": "2018",
      "gpa": "3.8",
      "honors": "Magna Cum Laude"
    }
  ],
  "skills": {
    "technical": ["TypeScript", "Python", "Go"],
    "languages": ["JavaScript", "Python", "Go", "SQL"],
    "frameworks": ["React", "Next.js", "NestJS"],
    "tools": ["Docker", "Kubernetes", "Git"],
    "soft_skills": ["Leadership", "Communication"],
    "certifications": ["AWS Solutions Architect"],
    "other": []
  },
  "projects": [
    {
      "name": "Resume Parser",
      "description": "OSS library for extracting structured data from resumes.",
      "technologies": ["Python", "spaCy"],
      "url": "github.com/janedoe/resume-parser"
    }
  ],
  "languages": [
    { "language": "English", "proficiency": "native" },
    { "language": "Spanish", "proficiency": "conversational" }
  ],
  "total_years_experience": 8,
  "seniority_level": "senior"  // intern | junior | mid | senior | lead | principal | executive
}`;

export const MATCH_RESPONSE_SHAPE = `{
  "overall_score": 82,                       // 0-100
  "verdict": "good_match",                   // strong_match | good_match | partial_match | weak_match | no_match
  "summary": "Strong technical fit with most required skills; gaps in Kubernetes depth.",
  "breakdown": {
    "skills": {
      "score": 85,                           // 0-100
      "matched_skills": ["TypeScript", "Node.js", "React", "PostgreSQL"],
      "missing_required_skills": ["Kubernetes"],
      "missing_preferred_skills": ["Kafka", "Terraform"]
    },
    "experience": {
      "score": 80,
      "required_years": 5,
      "candidate_years": 8,
      "relevant_roles": ["Senior Software Engineer at Acme Corp"],
      "notes": "Exceeds required years with payments-adjacent experience."
    },
    "education": {
      "score": 90,
      "notes": "CS degree from a top-tier university."
    },
    "industry": {
      "score": 70,
      "notes": "No direct fintech experience but strong platform engineering background."
    }
  },
  "strengths": ["8 years of TypeScript", "Led a platform team", "Strong OSS contributions"],
  "weaknesses": ["No Kubernetes in prior roles", "Limited event-driven architecture experience"],
  "recommendation": "Strong candidate — schedule a technical interview focused on infra."
}`;

export const GAPS_RESPONSE_SHAPE = `{
  "total_gap_score": 25,                     // 0-100, lower is better
  "summary": "Candidate is 3-6 months of targeted learning away from full readiness.",
  "critical_gaps": [
    {
      "skill": "Kubernetes",
      "importance": "required",              // required | preferred
      "candidate_level": "none",             // none | beginner | intermediate | advanced
      "required_level": "intermediate",      // beginner | intermediate | advanced | expert
      "how_to_bridge": "Complete a hands-on Kubernetes course and deploy a personal project.",
      "estimated_time_to_learn": "2-3 months",
      "resources": ["kubernetes.io/docs/tutorials", "Kubernetes Up & Running (book)"]
    }
  ],
  "nice_to_have_gaps": [
    {
      "skill": "Terraform",
      "how_to_bridge": "Build out IaC for a personal AWS project.",
      "estimated_time_to_learn": "3-4 weeks"
    }
  ],
  "experience_gaps": [
    {
      "area": "Fintech domain",
      "details": "No direct experience with payment processing or financial regulations.",
      "how_to_bridge": "Contribute to an OSS fintech project or study PCI-DSS basics."
    }
  ],
  "strengths_to_highlight": ["8 years of TypeScript", "Team leadership", "Platform engineering background"],
  "overall_readiness": "3_6_months",         // ready_now | 1_3_months | 3_6_months | 6_12_months | 12_plus_months
  "action_plan": [
    "Complete a Kubernetes certification (CKA)",
    "Ship an IaC side project using Terraform",
    "Read two books on distributed systems"
  ]
}`;

export const SCORE_RESPONSE_SHAPE = `{
  "overall_score": 78,                       // 0-100
  "grade": "B",                              // A | B | C | D | F
  "ats_friendly": true,
  "summary": "Well-structured resume; summary section could be more impactful.",
  "section_scores": {
    "contact_info":    { "score": 95, "issues": [] },
    "summary":         { "score": 65, "issues": ["Too generic, lacks quantified achievements"] },
    "work_experience": { "score": 85, "issues": [] },
    "education":       { "score": 80, "issues": [] },
    "skills":          { "score": 75, "issues": ["Consider grouping by proficiency level"] },
    "formatting":      { "score": 90, "issues": [] }
  },
  "ats_issues": [],
  "improvements": [
    {
      "priority": "high",                    // high | medium | low
      "section": "summary",
      "issue": "Summary is generic",
      "suggestion": "Rewrite to include 2-3 quantified achievements (e.g., 'Reduced latency by 40%')."
    }
  ],
  "strengths": ["Quantified achievements throughout experience", "Clean formatting"],
  "keywords_detected": ["TypeScript", "Node.js", "PostgreSQL", "AWS", "microservices"],
  "estimated_ats_pass_rate": 86              // 0-100
}`;

export const RESPONSE_SHAPES = {
  parse: PARSE_RESPONSE_SHAPE,
  match: MATCH_RESPONSE_SHAPE,
  gaps: GAPS_RESPONSE_SHAPE,
  score: SCORE_RESPONSE_SHAPE,
} as const;
