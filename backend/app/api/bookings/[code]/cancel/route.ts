import { getSession } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { handle, ok } from "@/lib/http";
import { bookingCancelSchema } from "@/lib/validation";
import {
  cancelBooking,
  cancelGuestBooking,
  getBookingDetail,
} from "@/services/booking.service";

/**
 * POST /api/bookings/:code/cancel
 *
 * Two authorization paths, same response shape (BookingDto):
 * - customer session that owns the booking (login flow, planned v1.1)
 * - `{ trackingCode }` in the body (guest flow, v1.0)
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const session = await getSession(request);
    const { code } = await params;
    const input = bookingCancelSchema.parse(await request.json().catch(() => ({})));

    if (session?.kind === "CUSTOMER") {
      await cancelBooking(code, input.reason, session, false);
      return ok(await getBookingDetail(code, { session }));
    }

    if (input.trackingCode) {
      return ok(await cancelGuestBooking(code, input.trackingCode, input.reason));
    }

    throw ApiError.unauthorized(
      "Sertakan trackingCode atau masuk sebagai pemilik booking untuk membatalkan.",
    );
  });
}
