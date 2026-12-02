import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { bookingCancelSchema } from "@/lib/validation";
import { cancelBooking } from "@/services/booking.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const { code } = await params;
    const input = bookingCancelSchema.parse(await request.json().catch(() => ({})));
    return ok(await cancelBooking(code, input.reason, session, false));
  });
}
