import { z } from "zod";

import { queueSourceSchema, queueStatusSchema } from "./enums";

/**
 * Response of `GET /api/queues/track/:code`.
 *
 * `:code` may be a `queueCode` (A-001), a `trackingCode` (TRK-...), or a
 * `bookingCode` (LC-2026-001). `trackingCode` is never returned here; it is
 * only issued once at booking creation and acts as the guest credential.
 */
export const queueTrackDtoSchema = z.object({
  /** Booking code when the queue comes from a booking, otherwise null. */
  bookingCode: z.string().nullable(),
  queueCode: z.string(),
  queueNumber: z.number().int().positive(),
  status: queueStatusSchema,
  queueDate: z.string(),
  source: queueSourceSchema,
  serviceName: z.string(),
  barberName: z.string().nullable(),
  chairNumber: z.number().int().nullable(),
  position: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  estimatedWaitMinutes: z.number().nonnegative(),
  calledAt: z.string().nullable(),
  updatedAt: z.string(),
  /** True when the requester is an admin. */
  canManage: z.boolean(),
});

export type QueueTrackDto = z.infer<typeof queueTrackDtoSchema>;

export const queueServingSchema = z.object({
  queueCode: z.string(),
  serviceName: z.string(),
  barberName: z.string().nullable(),
  chairNumber: z.number().int().nullable(),
  startedAt: z.string().nullable(),
});

export type QueueServing = z.infer<typeof queueServingSchema>;

/** Response of `GET /api/queues/live`. */
export const queueLiveDtoSchema = z.object({
  date: z.string(),
  waitingCount: z.number().int().nonnegative(),
  calledCount: z.number().int().nonnegative(),
  inServiceCount: z.number().int().nonnegative(),
  nextNumber: z.string(),
  estimatedWaitMinutes: z.number().nonnegative(),
  nowServing: z.string().nullable(),
  updatedAt: z.string(),
  serving: z.array(queueServingSchema),
});

export type QueueLiveDto = z.infer<typeof queueLiveDtoSchema>;
