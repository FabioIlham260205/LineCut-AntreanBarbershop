import { requireAdmin } from "@/lib/auth";
import { handle, okPage } from "@/lib/http";
import { parsePagination } from "@/lib/pagination";
import { listAdminNotifications } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    const url = new URL(request.url);

    return okPage(
      await listAdminNotifications({
        status: url.searchParams.get("status") ?? undefined,
        search: url.searchParams.get("search") ?? undefined,
        pagination: parsePagination(url.searchParams),
      }),
    );
  });
}
