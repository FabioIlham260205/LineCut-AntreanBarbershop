import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { queueCancelSchema } from "@/lib/validation";
import { cancelQueue } from "@/services/queue.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const { id } = await params;
    const input = queueCancelSchema.parse(await request.json().catch(() => ({})));
    return ok(await cancelQueue(id, input.reason, session, false));
  });
}
