import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { resendNotification } from "@/services/admin.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { id } = await params;
    return ok(await resendNotification(id, session));
  });
}
