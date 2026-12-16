import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { barberUpdateSchema } from "@/lib/validation";
import { updateBarber } from "@/services/admin.service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { id } = await params;
    const input = barberUpdateSchema.parse(await request.json());
    return ok(await updateBarber(id, input, session));
  });
}
