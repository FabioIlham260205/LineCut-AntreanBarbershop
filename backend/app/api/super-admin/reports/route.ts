import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { todayJakarta } from "@/lib/time";
import { getSuperAdminReports } from "@/services/super-admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireSuperAdmin(request);
    const url = new URL(request.url);
    const today = todayJakarta();
    const from = url.searchParams.get("from") ?? `${today.slice(0, 7)}-01`;
    const to = url.searchParams.get("to") ?? today;

    return ok(await getSuperAdminReports(from, to));
  });
}
