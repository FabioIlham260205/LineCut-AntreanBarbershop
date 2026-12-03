import { z } from "zod";

import { bookingStatusSchema, queueStatusSchema } from "./enums";

/**
 * Public (guest) booking input. This is the v1.0 flow: no login required.
 * The backend resolves `serviceId`/`barberId` automatically when omitted.
 */
export const guestBookingInputSchema = z.object({
  customerName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(20),
  /** YYYY-MM-DD in Asia/Jakarta. */
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** HH:mm in Asia/Jakarta. */
  timeSlot: z.string().regex(/^\d{2}:\d{2}$/),
  serviceId: z.string().uuid().optional(),
  barberId: z.string().uuid().optional(),
  notes: z.string().trim().max(500).optional(),
});

export type GuestBookingInput = z.infer<typeof guestBookingInputSchema>;

/**
 * Canonical booking response used by the guest flow and the booking detail
 * page. `status` is the queue status because that is what the customer sees;
 * `bookingStatus` keeps the booking lifecycle for admin tooling.
 */
export const bookingDtoSchema = z.object({
  code: z.string(),
  trackingCode: z.string().nullable(),
  status: queueStatusSchema,
  bookingStatus: bookingStatusSchema,
  queueCode: z.string().nullable(),
  queueNumber: z.number().int().nullable(),
  position: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  estimatedWaitMinutes: z.number().nonnegative(),
  customerName: z.string(),
  phone: z.string(),
  /** YYYY-MM-DD in Asia/Jakarta. */
  visitDate: z.string(),
  /** HH:mm in Asia/Jakarta. */
  timeSlot: z.string(),
  serviceName: z.string(),
  barberName: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type BookingDto = z.infer<typeof bookingDtoSchema>;

export const cancelBookingInputSchema = z.object({
  /** Required for guest bookings; optional when the request has a session. */
  trackingCode: z.string().trim().min(1).optional(),
  reason: z.string().trim().max(300).optional(),
});

export type CancelBookingInput = z.infer<typeof cancelBookingInputSchema>;
