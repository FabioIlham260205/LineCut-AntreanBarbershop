import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getSuperAdminDashboard } from "@/services/super-admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireSuperAdmin(request);
    return ok(await getSuperAdminDashboard());
  });
}
