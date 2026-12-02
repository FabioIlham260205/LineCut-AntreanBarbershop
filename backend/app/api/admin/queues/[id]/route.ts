import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getAdminQueueDetail } from "@/services/queue.service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    await requireAdmin(request);
    const { id } = await params;
    return ok(await getAdminQueueDetail(id));
  });
}
