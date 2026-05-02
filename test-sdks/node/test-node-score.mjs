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

const client = new Parsume({
  apiKey: API_KEY,
  baseUrl: "http://localhost:3000",
});

const result = await client.score({
  file: RESUME_PATH,
});

console.dir(result, { depth: null });
