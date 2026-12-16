import { getSession } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { walkInCreateSchema } from "@/lib/validation";
import { createWalkIn } from "@/services/queue.service";

export async function POST(request: Request) {
  return handle(async () => {
    const session = await getSession(request);
    const input = walkInCreateSchema.parse(await request.json());
    return ok(await createWalkIn(input, session), 201);
  });
}
