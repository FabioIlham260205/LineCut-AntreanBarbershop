import { z } from "zod";

export const serviceDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  durationMinutes: z.number().int().positive(),
  price: z.number().int().nonnegative(),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type ServiceDto = z.infer<typeof serviceDtoSchema>;

export const barberScheduleEntrySchema = z.object({
  day: z.number().int().min(0).max(6),
  start: z.string(),
  end: z.string(),
});

export const barberDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  specialty: z.string().nullable(),
  photoUrl: z.string().nullable(),
  chairNumber: z.number().int().nullable(),
  rating: z.number(),
  schedule: z.array(barberScheduleEntrySchema),
  leaveStart: z.string().nullable(),
  leaveEnd: z.string().nullable(),
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type BarberDto = z.infer<typeof barberDtoSchema>;

export const slotDtoSchema = z.object({
  startAt: z.string(),
  endAt: z.string(),
  label: z.string(),
});

export type SlotDto = z.infer<typeof slotDtoSchema>;
