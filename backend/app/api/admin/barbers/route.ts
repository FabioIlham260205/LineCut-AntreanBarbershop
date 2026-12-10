import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { barberCreateSchema } from "@/lib/validation";
import { createBarber, listBarbersWithStats } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await listBarbersWithStats());
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const input = barberCreateSchema.parse(await request.json());
    return ok(await createBarber(input, session), 201);
  });
}
