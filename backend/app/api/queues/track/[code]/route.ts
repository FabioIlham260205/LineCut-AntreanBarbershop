import { getSession } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { trackQueue } from "@/services/queue.service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const session = await getSession(request);
    const { code } = await params;
    return ok(await trackQueue(code, session));
  });
}
