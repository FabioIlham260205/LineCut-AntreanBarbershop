import type {
  BookingDto,
  BookingStatus,
  QueueSource,
  QueueStatus,
  QueueTrackDto,
} from "@linecut/shared";

import { dateTimeToMinutes, jakartaDateString, minutesToTime } from "./time";

export type PositionInfo = {
  position: number;
  total: number;
  estimatedWaitMinutes: number;
};

type SerializableBooking = {
  bookingCode: string;
  status: BookingStatus;
  serviceName: string;
  startAt: Date;
  createdAt: Date;
  updatedAt: Date;
  customer: { name: string; phone: string };
  barber: { name: string } | null;
  queue: {
    trackingCode: string;
    queueCode: string;
    queueNumber: number;
    status: QueueStatus;
    queueDate: string;
    updatedAt: Date;
  } | null;
};

type SerializableQueue = {
  queueCode: string;
  queueNumber: number;
  status: QueueStatus;
  queueDate: string;
  source: QueueSource;
  serviceName: string;
  calledAt: Date | null;
  updatedAt: Date;
  barber: { name: string; chairNumber: number | null } | null;
  booking: { bookingCode: string } | null;
};

function queueStatusFallback(status: BookingStatus): QueueStatus {
  switch (status) {
    case "DIBATALKAN":
      return "DIBATALKAN";
    case "NO_SHOW":
      return "NO_SHOW";
    case "SELESAI":
      return "SELESAI";
    default:
      return "MENUNGGU";
  }
}

/**
 * Maps a booking row (with its queue relation) into the canonical contract
 * DTO. Keep this free of database imports so it can be unit-tested.
 */
export function toBookingDto(
  booking: SerializableBooking,
  position: PositionInfo,
): BookingDto {
  const queue = booking.queue;

  return {
    code: booking.bookingCode,
    trackingCode: queue?.trackingCode ?? null,
    status: queue?.status ?? queueStatusFallback(booking.status),
    bookingStatus: booking.status,
    queueCode: queue?.queueCode ?? null,
    queueNumber: queue?.queueNumber ?? null,
    position: position.position,
    total: position.total,
    estimatedWaitMinutes: position.estimatedWaitMinutes,
    customerName: booking.customer.name,
    phone: booking.customer.phone,
    visitDate: jakartaDateString(booking.startAt),
    timeSlot: minutesToTime(dateTimeToMinutes(booking.startAt)),
    serviceName: booking.serviceName,
    barberName: booking.barber?.name ?? null,
    createdAt: booking.createdAt.toISOString(),
    updatedAt: (queue?.updatedAt ?? booking.updatedAt).toISOString(),
  };
}

/** Maps a queue row into the public tracking DTO (never exposes trackingCode). */
export function toQueueTrackDto(
  queue: SerializableQueue,
  position: PositionInfo,
  canManage: boolean,
): QueueTrackDto {
  return {
    bookingCode: queue.booking?.bookingCode ?? null,
    queueCode: queue.queueCode,
    queueNumber: queue.queueNumber,
    status: queue.status,
    queueDate: queue.queueDate,
    source: queue.source,
    serviceName: queue.serviceName,
    barberName: queue.barber?.name ?? null,
    chairNumber: queue.barber?.chairNumber ?? null,
    position: position.position,
    total: position.total,
    estimatedWaitMinutes: position.estimatedWaitMinutes,
    calledAt: queue.calledAt?.toISOString() ?? null,
    updatedAt: queue.updatedAt.toISOString(),
    canManage,
  };
}
