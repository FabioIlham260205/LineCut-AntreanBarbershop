import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { todayJakarta } from "@/lib/time";
import { getAdminDashboard } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    const url = new URL(request.url);
    return ok(await getAdminDashboard(url.searchParams.get("date") ?? todayJakarta()));
  });
}
