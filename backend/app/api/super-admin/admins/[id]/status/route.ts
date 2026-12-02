import { z } from "zod";

import { requireSuperAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { setAdminStatus } from "@/services/super-admin.service";

const schema = z.object({ isActive: z.boolean() });

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireSuperAdmin(request);
    const { id } = await params;
    const input = schema.parse(await request.json());
    return ok(await setAdminStatus(id, input.isActive, session));
  });
}
