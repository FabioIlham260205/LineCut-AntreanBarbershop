import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { staffCreateSchema } from "@/lib/validation";
import { createStaff, listStaff } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    return ok(await listStaff());
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const input = staffCreateSchema.parse(await request.json());
    return ok(await createStaff(input, session), 201);
  });
}
