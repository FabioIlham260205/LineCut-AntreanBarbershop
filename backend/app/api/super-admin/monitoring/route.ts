import { requireSuperAdmin } from "@/lib/auth";
import { handle, okPage } from "@/lib/http";
import { parsePagination } from "@/lib/pagination";
import { getMonitoring } from "@/services/super-admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireSuperAdmin(request);
    const url = new URL(request.url);

    return okPage(
      await getMonitoring({
        category: url.searchParams.get("category") ?? undefined,
        actor: url.searchParams.get("actor") ?? undefined,
        search: url.searchParams.get("search") ?? undefined,
        from: url.searchParams.get("from") ?? undefined,
        to: url.searchParams.get("to") ?? undefined,
        pagination: parsePagination(url.searchParams),
      }),
    );
  });
}
