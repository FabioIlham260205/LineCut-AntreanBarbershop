import { requireCustomer } from "@/lib/auth";
import { handle, ok } from "@/lib/http";
import { bookingCreateSchema } from "@/lib/validation";
import {
  createBooking,
  listCustomerBookings,
} from "@/services/booking.service";

export async function GET(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    return ok(await listCustomerBookings(session.sub));
  });
}

export async function POST(request: Request) {
  return handle(async () => {
    const session = await requireCustomer(request);
    const input = bookingCreateSchema.parse(await request.json());
    const booking = await createBooking(session.sub, input, session);
    return ok(booking, 201);
  });
}
