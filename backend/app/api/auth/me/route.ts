import { requireSession } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getMe } from "@/services/auth.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireSession(request);
    return ok(await getMe(session));
  });
}
