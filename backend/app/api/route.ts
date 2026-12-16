import { ok } from "@/lib/http";

export async function GET() {
  return ok({
    name: "LineCut API",
    version: "1.0.0",
    status: "ok",
    timezone: "Asia/Jakarta",
    health: "/api/health",
  });
}
