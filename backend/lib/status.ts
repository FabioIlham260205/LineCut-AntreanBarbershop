import { ApiError } from "./errors";

export const ACTIVE_QUEUE_STATUSES = [
  "MENUNGGU",
  "DIPANGGIL",
  "DILAYANI",
] as const;

export const ACTIVE_BOOKING_STATUSES = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
] as const;

export const QUEUE_STATUS_VALUES = [
  "MENUNGGU",
  "DIPANGGIL",
  "DILAYANI",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
] as const;

export const BOOKING_STATUS_VALUES = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
] as const;

export type QueueStatus = (typeof QUEUE_STATUS_VALUES)[number];
export type BookingStatus = (typeof BOOKING_STATUS_VALUES)[number];

export function parseQueueStatus(value?: string | null): QueueStatus | undefined {
  if (!value) return undefined;
  if (!(QUEUE_STATUS_VALUES as readonly string[]).includes(value)) {
    throw ApiError.badRequest("Status antrean tidak valid.");
  }
  return value as QueueStatus;
}

export function parseBookingStatus(
  value?: string | null,
): BookingStatus | undefined {
  if (!value) return undefined;
  if (!(BOOKING_STATUS_VALUES as readonly string[]).includes(value)) {
    throw ApiError.badRequest("Status booking tidak valid.");
  }
  return value as BookingStatus;
}

const queueTransitions: Record<QueueStatus, QueueStatus[]> = {
  MENUNGGU: ["DIPANGGIL", "DIBATALKAN", "NO_SHOW"],
  DIPANGGIL: ["DIPANGGIL", "DILAYANI", "NO_SHOW", "DIBATALKAN"],
  DILAYANI: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
  NO_SHOW: [],
};

const bookingTransitions: Record<BookingStatus, BookingStatus[]> = {
  MENUNGGU_KONFIRMASI: ["TERKONFIRMASI", "DIBATALKAN", "NO_SHOW"],
  TERKONFIRMASI: ["CHECK_IN", "DIBATALKAN", "NO_SHOW"],
  CHECK_IN: ["SELESAI", "DIBATALKAN", "NO_SHOW"],
  SELESAI: [],
  DIBATALKAN: [],
  NO_SHOW: [],
};

export function assertQueueTransition(
  current: QueueStatus,
  next: QueueStatus,
): void {
  if (!queueTransitions[current].includes(next)) {
    throw ApiError.conflict(
      "INVALID_TRANSITION",
      `Status antrean tidak dapat berubah dari ${current} menjadi ${next}.`,
    );
  }
}

export function assertBookingTransition(
  current: BookingStatus,
  next: BookingStatus,
): void {
  if (!bookingTransitions[current].includes(next)) {
    throw ApiError.conflict(
      "INVALID_TRANSITION",
      `Status booking tidak dapat berubah dari ${current} menjadi ${next}.`,
    );
  }
}

export function isActiveQueue(status: string): boolean {
  return (ACTIVE_QUEUE_STATUSES as readonly string[]).includes(status);
}

export function isActiveBooking(status: string): boolean {
  return (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status);
}
