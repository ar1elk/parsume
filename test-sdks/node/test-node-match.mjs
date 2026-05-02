import { fileURLToPath } from "url";
import { dirname, resolve } from "path";
import { Parsume } from "../../packages/sdk-node/dist/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const RESUME_PATH = resolve(__dirname, "../resume.pdf");

const API_KEY = process.env.PARSUME_API_KEY ?? "";
if (!API_KEY) {
  console.error("Set PARSUME_API_KEY env var");
  process.exit(1);
}

const JOB_DESCRIPTION = `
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

`;

const client = new Parsume({
  apiKey: API_KEY,
  baseUrl: "http://localhost:3000",
});

const result = await client.match({
  file: RESUME_PATH,
  jobDescription: JOB_DESCRIPTION,
});

console.dir(result, { depth: null });
