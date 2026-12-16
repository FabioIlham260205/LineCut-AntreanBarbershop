import { describe, expect, it } from "vitest";
import { bookingDtoSchema, queueTrackDtoSchema } from "@linecut/shared";
import {
  addBooking,
  addMockWalkIn,
  cancelMockBooking,
  getMockQueue,
  getMockQueueSummary,
} from "@/mocks/data";
import { mockServices } from "@/mocks/catalog-data";
import { queueLiveDtoSchema } from "@linecut/shared";

describe("mock data mengikuti kontrak API", () => {
  it("booking guest yang dibuat mock valid terhadap skema kontrak", () => {
    const booking = addBooking({
      customerName: "Budi Santoso",
      phone: "6281234567890",
      visitDate: "2026-12-05",
      timeSlot: "11:00",
    });

    expect(bookingDtoSchema.safeParse(booking).success).toBe(true);
    expect(booking.trackingCode).toBeTruthy();
    expect(booking.queueNumber).toBeGreaterThan(0);

    const queue = getMockQueue(booking.code);
    expect(queue).not.toBeNull();
    expect(queueTrackDtoSchema.safeParse(queue).success).toBe(true);
    expect(queue?.bookingCode).toBe(booking.code);
  });

  it("pembatalan guest memakai trackingCode dan mengubah status", () => {
    const booking = addBooking({
      customerName: "Siti",
      phone: "6281299998888",
      visitDate: "2026-12-06",
      timeSlot: "12:00",
    });

    const wrong = cancelMockBooking(booking.code, "TRK-SALAH");
    expect(wrong).toEqual({ error: "INVALID_TRACKING" });

    const cancelled = cancelMockBooking(booking.code, booking.trackingCode ?? "");
    expect("error" in cancelled).toBe(false);
    if (!("error" in cancelled)) {
      expect(cancelled.status).toBe("DIBATALKAN");
      expect(bookingDtoSchema.safeParse(cancelled).success).toBe(true);
    }
  });

  it("ringkasan antrean live valid terhadap skema kontrak", () => {
    const summary = getMockQueueSummary();
    expect(queueLiveDtoSchema.safeParse(summary).success).toBe(true);
  });

  it("walk-in mock memakai penomoran harian yang sama dengan booking", () => {
    const first = addMockWalkIn({
      name: "Walk In",
      phone: "6281255556666",
      serviceId: mockServices[0].id,
    });
    const second = addMockWalkIn({
      name: "Walk In Dua",
      phone: "6281255557777",
      serviceId: mockServices[0].id,
    });

    expect(first.source).toBe("WALK_IN");
    expect(first.bookingCode).toBeNull();
    expect(queueTrackDtoSchema.safeParse(first).success).toBe(true);
    expect(second.queueNumber).toBe(first.queueNumber + 1);
    expect(second.queueCode).toMatch(/^A-\d{3}$/);
  });
});
