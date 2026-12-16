import { handle, created } from "@/lib/http";
import { assertRateLimit, clientIp } from "@/lib/rate-limit";
import { guestBookingCreateSchema } from "@/lib/validation";
import { createGuestBooking } from "@/services/booking.service";

/**
 * Public guest booking (contract v1.0).
 *
 * POST /api/bookings/guest
 * Body: { customerName, phone, visitDate, timeSlot, serviceId?, barberId?, notes? }
 *
 * The backend resolves service/barber and creates the booking + queue in one
 * transaction, returning a trackingCode that acts as the guest credential.
 */
export async function POST(request: Request) {
  return handle(async () => {
    const input = guestBookingCreateSchema.parse(await request.json());
    assertRateLimit(`guest:${clientIp(request)}:${input.phone}`);
    return created(await createGuestBooking(input));
  });
}
