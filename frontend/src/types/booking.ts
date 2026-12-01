export const BOOKING_STATUSES = [
  "WAITING",
  "CALLED",
  "IN_SERVICE",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const ACTIVE_BOOKING_STATUSES: readonly BookingStatus[] = [
  "WAITING",
  "CALLED",
  "IN_SERVICE",
];

export interface Booking {
  code: string;
  queueNumber: number;
  status: BookingStatus;
  position: number;
  estimatedWaitMinutes: number;
  customerName: string;
  phone: string;
  visitDate: string;
  timeSlot: string;
  createdAt: string;
  updatedAt?: string;
}

export interface CreateBookingInput {
  customerName: string;
  phone: string;
  visitDate: string;
  timeSlot: string;
}

export interface CancelBookingResult {
  code: string;
  status: BookingStatus;
  cancelledAt: string;
}

export function isActiveBookingStatus(status: BookingStatus): boolean {
  return ACTIVE_BOOKING_STATUSES.includes(status);
}

export function isFinalBookingStatus(status: BookingStatus): boolean {
  return !isActiveBookingStatus(status);
}
