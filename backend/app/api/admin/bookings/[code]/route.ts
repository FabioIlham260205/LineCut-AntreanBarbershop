import { requireAdmin } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getAdminBooking } from "@/services/booking.service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    await requireAdmin(request);
    const { code } = await params;
    return ok(await getAdminBooking(code));
  });
}
