import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { adminUpdateSchema } from "@/lib/validation";
import { getAdminDetail, updateAdmin } from "@/services/super-admin.service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    await requireSuperAdmin(request);
    const { id } = await params;
    return ok(await getAdminDetail(id));
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireSuperAdmin(request);
    const { id } = await params;
    const input = adminUpdateSchema.parse(await request.json());
    return ok(await updateAdmin(id, input, session));
  });
}
