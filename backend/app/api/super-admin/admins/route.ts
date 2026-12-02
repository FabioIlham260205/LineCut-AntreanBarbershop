import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { adminCreateSchema } from "@/lib/validation";
import { createAdmin, listAdmins } from "@/services/super-admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireSuperAdmin(request);
    return ok(await listAdmins());
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireSuperAdmin(request);
    const input = adminCreateSchema.parse(await request.json());
    return ok(await createAdmin(input, session), 201);
  });
}
