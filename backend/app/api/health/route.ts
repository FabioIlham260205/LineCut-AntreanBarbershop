import { sql } from "drizzle-orm";

import { db } from "@/db";
import { handle, json } from "@/lib/http";

export async function GET() {
  return handle(async () => {
    try {
      await db.execute(sql`select 1`);
      return json({ data: { status: "connected", database: "connected" } });
    } catch {
      return json(
        {
          error: {
            code: "DATABASE_UNAVAILABLE",
            message: "Database tidak dapat dihubungi.",
            details: null,
          },
        },
        503,
      );
    }
  });
}
