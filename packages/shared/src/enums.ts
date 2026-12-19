import { z } from "zod";

/**
 * Booking and queue statuses are separate lifecycles. A booking can exist
 * without a queue (login flow / check-in at the shop), while a walk-in queue
 * has no booking. Do not merge them into one enum.
 */

export const BOOKING_STATUS_VALUES = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
] as const;

export type BookingStatus = (typeof BOOKING_STATUS_VALUES)[number];

export const ACTIVE_BOOKING_STATUSES = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
] as const satisfies readonly BookingStatus[];

export const QUEUE_STATUS_VALUES = [
  "MENUNGGU",
  "DIPANGGIL",
  "DILAYANI",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
] as const;

export type QueueStatus = (typeof QUEUE_STATUS_VALUES)[number];

export const ACTIVE_QUEUE_STATUSES = [
  "MENUNGGU",
  "DIPANGGIL",
  "DILAYANI",
] as const satisfies readonly QueueStatus[];

export const QUEUE_SOURCE_VALUES = ["BOOKING", "WALK_IN"] as const;
export type QueueSource = (typeof QUEUE_SOURCE_VALUES)[number];

export const ROLE_VALUES = ["SUPER_ADMIN", "ADMIN", "STAFF", "CUSTOMER"] as const;
export type Role = (typeof ROLE_VALUES)[number];

export const SESSION_KIND_VALUES = ["PROFILE", "CUSTOMER"] as const;
export type SessionKind = (typeof SESSION_KIND_VALUES)[number];

export const bookingStatusSchema = z.enum(BOOKING_STATUS_VALUES);
export const queueStatusSchema = z.enum(QUEUE_STATUS_VALUES);
export const queueSourceSchema = z.enum(QUEUE_SOURCE_VALUES);
export const roleSchema = z.enum(ROLE_VALUES);

export function isActiveQueueStatus(status: QueueStatus): boolean {
  return (ACTIVE_QUEUE_STATUSES as readonly string[]).includes(status);
}

export function isFinalQueueStatus(status: QueueStatus): boolean {
  return !isActiveQueueStatus(status);
}

export function isActiveBookingStatus(status: BookingStatus): boolean {
  return (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status);
}
