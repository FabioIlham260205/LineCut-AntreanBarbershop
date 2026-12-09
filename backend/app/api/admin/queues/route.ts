import { requireAdmin } from "@/lib/auth";
import { handle, okPage } from "@/lib/http";
import { parsePagination } from "@/lib/pagination";
import { todayJakarta } from "@/lib/time";
import { listAdminQueues } from "@/services/queue.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    const url = new URL(request.url);

    return okPage(
      await listAdminQueues({
        date: url.searchParams.get("date") ?? todayJakarta(),
        status: url.searchParams.get("status") ?? undefined,
        barberId: url.searchParams.get("barberId") ?? undefined,
        search: url.searchParams.get("search") ?? undefined,
        pagination: parsePagination(url.searchParams),
      }),
    );
  });
}
