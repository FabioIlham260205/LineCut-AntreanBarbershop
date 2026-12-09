import { requireAdmin } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { bookingCancelSchema } from "@/lib/validation";
import {
  cancelBooking,
  checkInBooking,
  confirmBooking,
} from "@/services/booking.service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string; action: string }> },
) {
  return handle(async () => {
    const session = await requireAdmin(request);
    const { code, action } = await params;

    switch (action) {
      case "confirm":
        return ok(await confirmBooking(code, session));
      case "check-in":
        return ok(await checkInBooking(code, session));
      case "cancel": {
        const input = bookingCancelSchema.parse(await request.json().catch(() => ({})));
        return ok(await cancelBooking(code, input.reason, session, true));
      }
      default:
        throw ApiError.notFound("Aksi booking tidak dikenal.");
    }
  });
}
