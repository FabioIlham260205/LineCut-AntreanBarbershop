import { z } from "zod";
import { getDefaultVisitDate, isPastDate, todayInJakarta } from "@/lib/date";

const PHONE_PATTERN = /^(?:\+62|62|0)8[1-9][0-9]{6,11}$/;
const TIME_SLOT_PATTERN = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;

function isWithinBookingWindow(isoDate: string): boolean {
  const today = todayInJakarta();
  if (isPastDate(isoDate)) return false;

  const start = new Date(`${today}T00:00:00+07:00`).getTime();
  const target = new Date(`${isoDate}T00:00:00+07:00`).getTime();
  const diffDays = Math.round((target - start) / (24 * 60 * 60 * 1000));

  return diffDays >= 0 && diffDays <= 30;
}

export const bookingSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(60, "Nama maksimal 60 karakter."),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Gunakan nomor HP Indonesia, misalnya 0812 3456 7890."),
  visitDate: z
    .string()
    .min(1, "Pilih tanggal kunjungan.")
    .refine((value) => isWithinBookingWindow(value), {
      message: "Tanggal harus antara hari ini dan 30 hari ke depan.",
    }),
  timeSlot: z
    .string()
    .regex(TIME_SLOT_PATTERN, "Pilih jam kunjungan.")
    .min(1, "Pilih jam kunjungan."),
});

export type BookingFormValues = z.infer<typeof bookingSchema>;

export function normalizePhone(phone: string): string {
  const compact = phone.replace(/[\s()-]/g, "");

  if (compact.startsWith("+62")) return compact.slice(1);
  if (compact.startsWith("62")) return compact;
  if (compact.startsWith("0")) return `62${compact.slice(1)}`;

  return compact;
}

export function createEmptyBookingForm(): BookingFormValues {
  return {
    customerName: "",
    phone: "",
    visitDate: getDefaultVisitDate(),
    timeSlot: "",
  };
}
