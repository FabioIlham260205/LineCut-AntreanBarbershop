import { delay, http, HttpResponse } from "msw";
import { addBooking, cancelMockBooking, findBooking, isSlotAlreadyFull } from "@/mocks/data";
import type { CreateBookingInput } from "@/types/booking";

const MOCK_DELAY = 250;

function errorResponse(status: number, code: string, message: string) {
  return HttpResponse.json({ code, message }, { status });
}

function isCreateBookingInput(value: unknown): value is CreateBookingInput {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.customerName === "string" &&
    typeof candidate.phone === "string" &&
    typeof candidate.visitDate === "string" &&
    typeof candidate.timeSlot === "string"
  );
}

export const bookingHandlers = [
  http.post("/api/bookings", async ({ request }) => {
    await delay(MOCK_DELAY);

    const body: unknown = await request.json();
    if (!isCreateBookingInput(body)) {
      return errorResponse(400, "INVALID_BODY", "Data booking tidak lengkap.");
    }

    if (isSlotAlreadyFull(body.timeSlot)) {
      return errorResponse(
        409,
        "SLOT_FULL",
        "Slot jam tersebut sudah penuh. Silakan pilih jam lain.",
      );
    }

    const booking = addBooking(body);
    return HttpResponse.json(booking, { status: 201 });
  }),

  http.get("/api/bookings/:code", async ({ params }) => {
    await delay(MOCK_DELAY);

    const booking = findBooking(String(params.code));
    if (!booking) {
      return errorResponse(404, "BOOKING_NOT_FOUND", "Kode booking tidak ditemukan.");
    }

    return HttpResponse.json(booking);
  }),

  http.post("/api/bookings/:code/cancel", async ({ params }) => {
    await delay(MOCK_DELAY);

    const result = cancelMockBooking(String(params.code));
    if ("error" in result) {
      if (result.error === "NOT_FOUND") {
        return errorResponse(404, "BOOKING_NOT_FOUND", "Kode booking tidak ditemukan.");
      }

      return errorResponse(
        409,
        "NOT_CANCELLABLE",
        "Booking ini tidak bisa dibatalkan karena sudah dipanggil atau selesai.",
      );
    }

    return HttpResponse.json({
      code: result.code,
      status: result.status,
      cancelledAt: result.updatedAt ?? new Date().toISOString(),
    });
  }),
];
