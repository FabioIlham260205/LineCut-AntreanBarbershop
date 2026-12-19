import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { todayJakarta } from "@/lib/time";
import { getAdminReports } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    const url = new URL(request.url);
    const today = todayJakarta();
    const from = url.searchParams.get("from") ?? `${today.slice(0, 7)}-01`;
    const to = url.searchParams.get("to") ?? today;

    return ok(await getAdminReports(from, to));
  });
}
