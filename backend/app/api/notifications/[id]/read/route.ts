import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { markNotificationRead } from "@/services/customer.service";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const { id } = await params;
    return ok(await markNotificationRead(session.sub, id));
  });
}
