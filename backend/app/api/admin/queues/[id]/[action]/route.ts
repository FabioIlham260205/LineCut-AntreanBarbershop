import { requireAdmin } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { queueCallSchema, queueCancelSchema } from "@/lib/validation";
import {
  callQueue,
  cancelQueue,
  finishQueue,
  noShowQueue,
  notifyTenMinutes,
  startQueue,
} from "@/services/queue.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; action: string }> },
) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { id, action } = await params;

    switch (action) {
      case "call": {
        const input = queueCallSchema.parse(await request.json().catch(() => ({})));
        return ok(await callQueue(id, session, input.barberId));
      }
      case "start":
        return ok(await startQueue(id, session));
      case "finish":
        return ok(await finishQueue(id, session));
      case "no-show":
        return ok(await noShowQueue(id, session));
      case "cancel": {
        const input = queueCancelSchema.parse(await request.json().catch(() => ({})));
        return ok(await cancelQueue(id, input.reason, session, true));
      }
      case "notify":
        return ok(await notifyTenMinutes(id, session));
      default:
        throw ApiError.notFound("Aksi antrean tidak dikenal.");
    }
  });
}
