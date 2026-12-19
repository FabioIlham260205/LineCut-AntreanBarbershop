import { describe, expect, it } from "vitest";
import { todayInJakarta } from "@/lib/date";
import {
  bookingSchema,
  createEmptyBookingForm,
  normalizePhone,
} from "@/lib/validators/booking";

describe("normalizePhone", () => {
  it("mengubah nomor 0 menjadi format 62", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
  });

  it("mempertahankan format 62 dan menghapus +", () => {
    expect(normalizePhone("+6281234567890")).toBe("6281234567890");
  });
});

describe("bookingSchema", () => {
  const validValues = {
    customerName: "Budi Santoso",
    phone: "081234567890",
    visitDate: todayInJakarta(),
    timeSlot: "14:00",
  };

  it("menerima data booking yang valid", () => {
    const result = bookingSchema.safeParse(validValues);
    expect(result.success).toBe(true);
  });

  it("menolak nama yang terlalu pendek", () => {
    const result = bookingSchema.safeParse({ ...validValues, customerName: "B" });
    expect(result.success).toBe(false);
  });

  it("menolak nomor HP yang tidak valid", () => {
    const result = bookingSchema.safeParse({ ...validValues, phone: "12345" });
    expect(result.success).toBe(false);
  });

  it("menolak tanggal yang sudah lewat", () => {
    const yesterday = todayInJakarta(new Date(Date.now() - 24 * 60 * 60 * 1000));
    const result = bookingSchema.safeParse({ ...validValues, visitDate: yesterday });
    expect(result.success).toBe(false);
  });

  it("menolak format jam yang salah", () => {
    const result = bookingSchema.safeParse({ ...validValues, timeSlot: "25:99" });
    expect(result.success).toBe(false);
  });
});

describe("createEmptyBookingForm", () => {
  it("mengisi tanggal default yang valid", () => {
    const values = createEmptyBookingForm();
    expect(values.customerName).toBe("");
    expect(values.timeSlot).toBe("");
    expect(bookingSchema.shape.visitDate.safeParse(values.visitDate).success).toBe(true);
  });
});
