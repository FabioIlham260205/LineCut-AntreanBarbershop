import { delay, http, HttpResponse } from "msw";
import {
  addBooking,
  cancelMockBooking,
  findBooking,
  isSlotAlreadyFull,
} from "@/mocks/data";
import type { CreateBookingInput } from "@/types/booking";

const MOCK_DELAY = 250;

function ok(data: unknown, status = 200) {
  return HttpResponse.json({ data }, { status });
}

function fail(status: number, code: string, message: string) {
  return HttpResponse.json(
    { error: { code, message, details: null } },
    { status },
  );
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
  http.post("/api/bookings/guest", async ({ request }) => {
    await delay(MOCK_DELAY);

    const body: unknown = await request.json();
    if (!isCreateBookingInput(body)) {
      return fail(400, "VALIDATION_ERROR", "Data booking tidak lengkap.");
    }

    if (isSlotAlreadyFull(body.timeSlot)) {
      return fail(
        409,
        "SLOT_CONFLICT",
        "Slot jam tersebut sudah penuh. Silakan pilih jam lain.",
      );
    }

    return ok(addBooking(body), 201);
  }),

  http.get("/api/bookings/:code", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const booking = findBooking(String(params.code));
    if (!booking) {
      return fail(404, "NOT_FOUND", "Kode booking tidak ditemukan.");
    }

    const trackingCode = new URL(request.url).searchParams.get("trackingCode");
    const demo = booking.code.startsWith("LC-DEMO");
    if (!demo && booking.trackingCode && trackingCode !== booking.trackingCode) {
      return fail(404, "NOT_FOUND", "Kode booking tidak ditemukan.");
    }

    return ok(booking);
  }),

  http.post("/api/bookings/:code/cancel", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const body = (await request.json().catch(() => ({}))) as {
      trackingCode?: string;
    };

    const result = cancelMockBooking(String(params.code), body.trackingCode);
    if ("error" in result) {
      if (result.error === "NOT_FOUND" || result.error === "INVALID_TRACKING") {
        return fail(404, "NOT_FOUND", "Kode booking tidak ditemukan.");
      }

      return fail(
        409,
        "INVALID_STATUS",
        "Booking ini tidak bisa dibatalkan karena sudah dipanggil atau selesai.",
      );
    }

    return ok(result);
  }),
];
