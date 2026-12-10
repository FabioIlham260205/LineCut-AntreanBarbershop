import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { getBookingTrackingCode } from "@/lib/storage";
import { normalizePhone } from "@/lib/validators/booking";
import type {
  Booking,
  CancelBookingInput,
  CreateBookingInput,
} from "@/types/booking";

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  const payload = {
    customerName: input.customerName.trim(),
    phone: normalizePhone(input.phone),
    visitDate: input.visitDate,
    timeSlot: input.timeSlot,
  };

  const { data } = await api.post<Booking>(endpoints.guestBooking, payload);
  return data;
}

export async function getBooking(code: string): Promise<Booking> {
  const trackingCode = getBookingTrackingCode(code);

  const { data } = await api.get<Booking>(endpoints.booking(code), {
    params: trackingCode ? { trackingCode } : undefined,
  });

  return data;
}

export async function cancelBooking(code: string): Promise<Booking> {
  const trackingCode = getBookingTrackingCode(code);
  const body: CancelBookingInput = { trackingCode: trackingCode ?? undefined };

  const { data } = await api.post<Booking>(endpoints.cancelBooking(code), body);
  return data;
}
