import { Parsume } from "../../packages/sdk-node/dist/index.js";

const API_KEY = process.env.PARSUME_API_KEY ?? "";
if (!API_KEY) {
  console.error("Set PARSUME_API_KEY env var");
  process.exit(1);
}

const client = new Parsume({
  apiKey: API_KEY,
  baseUrl: "http://localhost:3000",
});

const result = await client.score({
  file: "test-sdks/resume.pdf",
});

console.dir(result, { depth: null });
