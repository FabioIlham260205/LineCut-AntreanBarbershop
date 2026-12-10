import { ACTIVE_QUEUE_STATUSES } from "@linecut/shared";
import type { QueueStatus } from "@linecut/shared";

export type {
  BookingDto as Booking,
  BookingStatus,
  CancelBookingInput,
  GuestBookingInput as CreateBookingInput,
  QueueStatus,
} from "@linecut/shared";

export function isActiveBookingStatus(status: QueueStatus): boolean {
  return (ACTIVE_QUEUE_STATUSES as readonly string[]).includes(status);
}

export function isFinalBookingStatus(status: QueueStatus): boolean {
  return !isActiveBookingStatus(status);
}
