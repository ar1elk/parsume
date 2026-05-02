import dataclasses
import json
import os
import sys
from pathlib import Path

from parsume import Parsume

API_KEY = os.environ.get("PARSUME_API_KEY", "")
if not API_KEY:
    print("Set PARSUME_API_KEY env var", file=sys.stderr)
    sys.exit(1)

RESUME_PATH = Path(__file__).parent.parent / "resume.pdf"

JOB_DESCRIPTION = """
Senior Full-Stack Engineer - FinTech Startup

Location: Remote (US)
Salary: $160,000 - $200,000

About Us:
We're a fast-growing fintech startup building the next generation of payment infrastructure. Our platform processes millions of transactions daily and we're looking for a senior engineer to help scale our systems.

Responsibilities:
- Design and build scalable microservices using Node.js and TypeScript
- Develop and maintain React-based front-end applications with a focus on performance and accessibility
- Architect and optimize PostgreSQL databases handling high-throughput transactional workloads
- Build and maintain CI/CD pipelines and cloud infrastructure on AWS
- Implement robust authentication and authorization systems (OAuth 2.0, JWT)
- Write comprehensive automated tests (unit, integration, e2e) and maintain 85%+ code coverage
- Collaborate with product and design teams in an Agile environment
- Participate in on-call rotations and incident response

Requirements:
- 5+ years of professional software engineering experience
- Strong proficiency in TypeScript and Node.js
- Experience with React and modern front-end frameworks (Next.js preferred)
- Deep knowledge of PostgreSQL and database optimization
- Experience with AWS services (ECS, RDS, SQS, Lambda, CloudFormation)
- Familiarity with Docker and container orchestration (Kubernetes preferred)
- Experience building and consuming RESTful and GraphQL APIs
- Strong understanding of security best practices and OWASP guidelines
- Excellent communication skills and experience working in remote teams

Nice to Have:
- Experience in fintech or payments industry
- Knowledge of event-driven architectures (Kafka, RabbitMQ)
- Experience with infrastructure-as-code (Terraform, Pulumi)
- Contributions to open-source projects
- Experience with Go or Rust
"""

client = Parsume(api_key=API_KEY, base_url="http://localhost:3000")

result = client.match(str(RESUME_PATH), JOB_DESCRIPTION)

print(json.dumps(dataclasses.asdict(result), indent=2, default=str))
