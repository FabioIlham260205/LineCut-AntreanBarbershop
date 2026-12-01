import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { normalizePhone } from "@/lib/validators/booking";
import type { Booking, CancelBookingResult, CreateBookingInput } from "@/types/booking";

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const payload: CreateBookingInput = {
    customerName: input.customerName.trim(),
    phone: normalizePhone(input.phone),
    visitDate: input.visitDate,
    timeSlot: input.timeSlot,
  };

  const { data } = await api.post<Booking>(endpoints.bookings, payload);
  return data;
}

export async function getBooking(code: string): Promise<Booking> {
  const { data } = await api.get<Booking>(endpoints.booking(code));
  return data;
}

export async function cancelBooking(code: string): Promise<CancelBookingResult> {
  const { data } = await api.post<CancelBookingResult>(endpoints.cancelBooking(code));
  return data;
}
