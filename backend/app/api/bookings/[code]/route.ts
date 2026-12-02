import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getBookingByCode } from "@/services/booking.service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const { code } = await params;
    return ok(await getBookingByCode(code, session.sub));
  });
}
