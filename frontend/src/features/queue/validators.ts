import { z } from "zod";

const PHONE_PATTERN = /^(?:\+62|62|0)8[1-9][0-9]{6,11}$/;

export const walkInSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(60, "Nama maksimal 60 karakter."),
  phone: z
    .string()
    .trim()
    .regex(PHONE_PATTERN, "Gunakan nomor HP Indonesia, misalnya 0812 3456 7890."),
  serviceId: z.string().uuid("Pilih layanan yang tersedia."),
  barberId: z.union([z.literal(""), z.string().uuid("Pilih barber yang tersedia.")]),
  notes: z.string().trim().max(500, "Catatan maksimal 500 karakter."),
});

export type WalkInFormValues = z.infer<typeof walkInSchema>;

export function createEmptyWalkInForm(
  customer?: { name: string; phone: string } | null,
): WalkInFormValues {
  return {
    name: customer?.name ?? "",
    phone: customer?.phone ?? "",
    serviceId: "",
    barberId: "",
    notes: "",
  };
}
