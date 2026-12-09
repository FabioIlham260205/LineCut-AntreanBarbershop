import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { staffUpdateSchema } from "@/lib/validation";
import { updateStaff } from "@/services/admin.service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { id } = await params;
    const input = staffUpdateSchema.parse(await request.json());
    return ok(await updateStaff(id, input, session));
  });
}
