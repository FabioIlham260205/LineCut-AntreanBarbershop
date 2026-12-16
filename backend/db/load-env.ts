import { config } from "dotenv";

// Load .env.local first (Next.js convention), then .env as a fallback.
config({ path: ".env.local" });
config();
