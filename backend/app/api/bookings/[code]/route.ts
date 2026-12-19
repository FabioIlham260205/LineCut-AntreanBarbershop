import { getSession } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { getBookingDetail } from "@/services/booking.service";

/**
 * GET /api/bookings/:code
 *
 * Authorized by:
 * - a customer session that owns the booking, or
 * - a `?trackingCode=` query parameter for guest bookings.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  return handle(async () => {
    const session = await getSession(request);
    const { code } = await params;
    const trackingCode = new URL(request.url).searchParams.get("trackingCode");

    return ok(
      await getBookingDetail(code, {
        session,
        trackingCode,
      }),
    );
  });
}
