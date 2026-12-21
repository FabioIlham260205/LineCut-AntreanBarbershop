import { cancelBookingInputSchema, guestBookingInputSchema } from "@linecut/shared";
import { z } from "zod";

export const uuidSchema = z.string().uuid("ID tidak valid.");
export const dateOnlySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal harus berformat YYYY-MM-DD.");
export const timeOnlySchema = z
  .string()
  .regex(/^\d{2}:\d{2}$/, "Jam harus berformat HH:mm.");
export const isoDateTimeSchema = z
  .string()
  .datetime({ offset: true, message: "Tanggal/waktu tidak valid." });

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Format email tidak valid.");

export const phoneSchema = z
  .string()
  .trim()
  .min(8, "Nomor telepon terlalu pendek.")
  .max(20, "Nomor telepon terlalu panjang.")
  .transform((value) => value.replace(/[\s().-]/g, ""))
  .transform((value) => {
    if (value.startsWith("+62")) return `0${value.slice(3)}`;
    if (value.startsWith("62")) return `0${value.slice(2)}`;
    return value;
  })
  .refine(
    (value) => /^(\+62|62|0)8[0-9]{8,12}$/.test(value),
    "Nomor telepon Indonesia tidak valid.",
  );

export const passwordSchema = z
  .string()
  .min(8, "Kata sandi minimal 8 karakter.")
  .max(72, "Kata sandi maksimal 72 karakter.");

export const customerRegisterSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: phoneSchema,
  email: emailSchema,
  password: passwordSchema,
  hairNotes: z.string().trim().max(500).optional(),
});

export const customerLoginSchema = z.object({
  identifier: z.string().trim().min(3),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const staffLoginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().min(20),
  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const customerProfileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: emailSchema.optional(),
  hairNotes: z.string().trim().max(500).nullable().optional(),
});

export const bookingCreateSchema = z.object({
  serviceId: uuidSchema,
  barberId: uuidSchema,
  startAt: isoDateTimeSchema,
  notes: z.string().trim().max(500).optional(),
});

/**
 * Guest booking (v1.0). The backend resolves `serviceId`/`barberId` when they
 * are omitted, so the customer only sends name, phone, date, and time.
 */
export const guestBookingCreateSchema = guestBookingInputSchema.extend({
  // Backend normalizes Indonesian phone numbers (62/+62 -> 0) before lookup.
  phone: phoneSchema,
});

export const bookingCancelSchema = cancelBookingInputSchema;

export const walkInCreateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  phone: phoneSchema.optional(),
  serviceId: uuidSchema,
  barberId: uuidSchema.nullable().optional(),
  notes: z.string().trim().max(500).optional(),
});

export const queueCallSchema = z.object({
  barberId: uuidSchema.optional(),
});

export const queueCancelSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().url("Endpoint push tidak valid.").max(2048),
  keys: z.object({
    p256dh: z.string().min(20).max(255),
    auth: z.string().min(8).max(255),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().url("Endpoint push tidak valid.").max(2048),
});

export const settingsUpdateSchema = z.object({
  settings: z.record(z.string(), z.unknown()),
});

export const barberCreateSchema = z.object({
  name: z.string().trim().min(2).max(100),
  specialty: z.string().trim().max(150).nullable().optional(),
  photoUrl: z.string().url().nullable().optional(),
  chairNumber: z.number().int().positive().nullable().optional(),
  rating: z.number().min(0).max(5).optional(),
  schedule: z
    .array(
      z.object({
        day: z.number().int().min(0).max(6),
        start: timeOnlySchema,
        end: timeOnlySchema,
      }),
    )
    .optional(),
  leaveStart: dateOnlySchema.nullable().optional(),
  leaveEnd: dateOnlySchema.nullable().optional(),
  isActive: z.boolean().optional(),
});

export const barberUpdateSchema = barberCreateSchema.partial();

export const staffCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: emailSchema,
  shift: z.string().trim().max(50).nullable().optional(),
  role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
  isActive: z.boolean().optional(),
});

export const staffUpdateSchema = staffCreateSchema.partial().extend({
  password: passwordSchema.optional(),
});

export const adminCreateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
  shift: z.string().trim().max(50).nullable().optional(),
});

export const adminUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: emailSchema.optional(),
  password: passwordSchema.optional(),
  shift: z.string().trim().max(50).nullable().optional(),
});

export type CustomerRegisterInput = z.infer<typeof customerRegisterSchema>;
export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
export type GuestBookingCreateInput = z.infer<typeof guestBookingCreateSchema>;
export type WalkInCreateInput = z.infer<typeof walkInCreateSchema>;
