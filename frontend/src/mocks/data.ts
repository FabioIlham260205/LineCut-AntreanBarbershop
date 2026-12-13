import type {
  QueueTrackDto,
  QueueStatus as QueueStatusValue,
} from "@linecut/shared";
import type { Booking, CreateBookingInput } from "@/types/booking";
import type { QueueSummary } from "@/types/queue";
import { mockPublicBarbers, mockServices } from "@/mocks/catalog-data";

const AVERAGE_SERVICE_MINUTES = 20;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

let queueSequence = 10;
let trackingSequence = 0;

const bookings = new Map<string, Booking>();
const walkInCodes = new Set<string>();

function nowIso(): string {
  return new Date().toISOString();
}

function todayJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function currentJakartaTime(): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
}

function randomCode(): string {
  let suffix = "";
  for (let index = 0; index < 5; index += 1) {
    suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `LC-${suffix}`;
}

function uniqueBookingCode(): string {
  let code = randomCode();
  while (bookings.has(code)) {
    code = randomCode();
  }
  return code;
}

function trackingCode(): string {
  trackingSequence += 1;
  return `TRK-DEMO${String(trackingSequence).padStart(2, "0")}`;
}

function waitingBookings(): Booking[] {
  return [...bookings.values()]
    .filter((booking) => booking.status === "MENUNGGU")
    .sort((left, right) => (left.queueNumber ?? 0) - (right.queueNumber ?? 0));
}

function activeBookings(): Booking[] {
  return [...bookings.values()]
    .filter(
      (booking) =>
        booking.status === "MENUNGGU" ||
        booking.status === "DIPANGGIL" ||
        booking.status === "DILAYANI",
    )
    .sort((left, right) => (left.queueNumber ?? 0) - (right.queueNumber ?? 0));
}

function positionFor(booking: Booking): number {
  if (!["MENUNGGU", "DIPANGGIL", "DILAYANI"].includes(booking.status)) return 0;
  if (booking.status === "DILAYANI") return 1;

  const index = activeBookings().findIndex((item) => item.code === booking.code);
  return index === -1 ? 1 : index + 1;
}

function refreshBooking(booking: Booking): Booking {
  const position = positionFor(booking);
  const updated: Booking = {
    ...booking,
    position,
    total: activeBookings().length,
    estimatedWaitMinutes:
      booking.status === "DILAYANI" ? 0 : Math.max(0, position - 1) * AVERAGE_SERVICE_MINUTES,
    updatedAt: nowIso(),
  };
  bookings.set(booking.code, updated);
  return updated;
}

function seedBooking(partial: {
  code: string;
  queueNumber: number;
  status: QueueStatusValue;
  customerName: string;
  phone: string;
  timeSlot: string;
  visitDate: string;
  minutesAgo: number;
  trackingCode: string;
}): void {
  const createdAt = new Date(Date.now() - partial.minutesAgo * 60_000).toISOString();
  const booking: Booking = {
    code: partial.code,
    trackingCode: partial.trackingCode,
    status: partial.status,
    bookingStatus: "CHECK_IN",
    queueCode: `A-${String(partial.queueNumber).padStart(3, "0")}`,
    queueNumber: partial.queueNumber,
    position: 0,
    total: 0,
    estimatedWaitMinutes: 0,
    customerName: partial.customerName,
    phone: partial.phone,
    visitDate: partial.visitDate,
    timeSlot: partial.timeSlot,
    serviceName: "Potong Rambut",
    barberName: "Andi",
    createdAt,
    updatedAt: createdAt,
  };
  bookings.set(booking.code, booking);
}

function seed(): void {
  if (bookings.size > 0) return;

  const today = todayJakarta();

  seedBooking({
    code: "LC-DEMO1",
    queueNumber: 8,
    status: "DILAYANI",
    customerName: "Raka",
    phone: "6281234567890",
    timeSlot: "13:00",
    visitDate: today,
    minutesAgo: 55,
    trackingCode: "TRK-DEMO01",
  });
  seedBooking({
    code: "LC-DEMO2",
    queueNumber: 9,
    status: "DIPANGGIL",
    customerName: "Dimas",
    phone: "6281298765432",
    timeSlot: "13:30",
    visitDate: today,
    minutesAgo: 40,
    trackingCode: "TRK-DEMO02",
  });
  seedBooking({
    code: "LC-DEMO3",
    queueNumber: 10,
    status: "MENUNGGU",
    customerName: "Budi",
    phone: "6281211112222",
    timeSlot: "14:00",
    visitDate: today,
    minutesAgo: 20,
    trackingCode: "TRK-DEMO03",
  });
  seedBooking({
    code: "LC-DEMO4",
    queueNumber: 11,
    status: "MENUNGGU",
    customerName: "Yoga",
    phone: "6281233334444",
    timeSlot: "14:30",
    visitDate: today,
    minutesAgo: 10,
    trackingCode: "TRK-DEMO04",
  });

  queueSequence = 11;
  trackingSequence = 4;
  [...bookings.values()].forEach(refreshBooking);
}

seed();

export function listBookings(): Booking[] {
  return [...bookings.values()];
}

export function findBooking(code: string): Booking | null {
  const normalized = code.trim().toUpperCase();
  return (
    bookings.get(normalized) ??
    [...bookings.values()].find((booking) => booking.queueCode === normalized) ??
    null
  );
}

export function addBooking(input: CreateBookingInput): Booking {
  queueSequence += 1;
  const booking: Booking = {
    code: uniqueBookingCode(),
    trackingCode: trackingCode(),
    status: "MENUNGGU",
    bookingStatus: "CHECK_IN",
    queueCode: `A-${String(queueSequence).padStart(3, "0")}`,
    queueNumber: queueSequence,
    position: waitingBookings().length + 1,
    total: activeBookings().length + 1,
    estimatedWaitMinutes: waitingBookings().length * AVERAGE_SERVICE_MINUTES,
    customerName: input.customerName,
    phone: input.phone,
    visitDate: input.visitDate,
    timeSlot: input.timeSlot,
    serviceName: "Potong Rambut",
    barberName: "Andi",
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  bookings.set(booking.code, booking);
  return refreshBooking(booking);
}

export interface MockWalkInInput {
  name?: string;
  phone?: string;
  serviceId: string;
  barberId?: string | null;
  notes?: string;
}

/**
 * Mirrors the backend walk-in flow: one shared daily counter for booking and
 * walk-in queues, a queue code such as `A-012`, and no booking code.
 */
export function addMockWalkIn(input: MockWalkInInput): QueueTrackDto {
  queueSequence += 1;

  const service = mockServices.find((item) => item.id === input.serviceId) ?? mockServices[0];
  const barber = input.barberId
    ? mockPublicBarbers.find((item) => item.id === input.barberId) ?? null
    : null;
  const queueCode = `A-${String(queueSequence).padStart(3, "0")}`;

  const queue: Booking = {
    code: queueCode,
    trackingCode: trackingCode(),
    status: "MENUNGGU",
    bookingStatus: "CHECK_IN",
    queueCode,
    queueNumber: queueSequence,
    position: waitingBookings().length + 1,
    total: activeBookings().length + 1,
    estimatedWaitMinutes: waitingBookings().length * AVERAGE_SERVICE_MINUTES,
    customerName: input.name?.trim() || "Pelanggan Walk-in",
    phone: input.phone?.trim() || "-",
    visitDate: todayJakarta(),
    timeSlot: currentJakartaTime(),
    serviceName: service?.name ?? "Potong Rambut",
    barberName: barber?.name ?? null,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  walkInCodes.add(queueCode);
  bookings.set(queue.code, queue);

  const tracked = getMockQueue(queueCode);
  if (!tracked) throw new Error("Gagal membuat antrean walk-in mock.");
  return tracked;
}

export function cancelMockBooking(
  code: string,
  providedTrackingCode?: string,
): Booking | { error: "NOT_FOUND" | "NOT_CANCELLABLE" | "INVALID_TRACKING" } {
  const booking = findBooking(code);
  if (!booking) return { error: "NOT_FOUND" };

  // Demo codes are seeded for the UI tour, so they can be cancelled without
  // a stored tracking code. Newly created bookings require the real one.
  const demo = booking.code.startsWith("LC-DEMO");
  if (
    !demo &&
    booking.trackingCode &&
    providedTrackingCode !== booking.trackingCode
  ) {
    return { error: "INVALID_TRACKING" };
  }

  if (booking.status !== "MENUNGGU") return { error: "NOT_CANCELLABLE" };

  const cancelled: Booking = {
    ...booking,
    status: "DIBATALKAN",
    bookingStatus: "DIBATALKAN",
    position: 0,
    estimatedWaitMinutes: 0,
    updatedAt: nowIso(),
  };

  bookings.set(cancelled.code, cancelled);
  return cancelled;
}

export function getMockQueue(code: string): QueueTrackDto | null {
  const booking = findBooking(code);
  if (!booking) return null;

  const refreshed = refreshBooking(booking);
  const isWalkIn = walkInCodes.has(refreshed.queueCode ?? "");

  const queueDate = refreshed.visitDate;
  return {
    bookingCode: isWalkIn ? null : refreshed.code,
    queueCode: refreshed.queueCode ?? "A-000",
    queueNumber: refreshed.queueNumber ?? 0,
    status: refreshed.status,
    queueDate,
    source: isWalkIn ? "WALK_IN" : "BOOKING",
    serviceName: refreshed.serviceName,
    barberName: refreshed.barberName,
    chairNumber: 1,
    position: refreshed.position,
    total: refreshed.total,
    estimatedWaitMinutes: refreshed.estimatedWaitMinutes,
    calledAt: refreshed.status === "DIPANGGIL" ? nowIso() : null,
    updatedAt: refreshed.updatedAt,
    canManage: false,
  };
}

export function getMockQueueSummary(): QueueSummary {
  const waiting = waitingBookings();
  const serving = [...bookings.values()].filter(
    (booking) => booking.status === "DILAYANI",
  );

  return {
    date: todayJakarta(),
    waitingCount: waiting.length,
    calledCount: [...bookings.values()].filter(
      (booking) => booking.status === "DIPANGGIL",
    ).length,
    inServiceCount: serving.length,
    nextNumber: `A-${String(queueSequence + 1).padStart(3, "0")}`,
    estimatedWaitMinutes: waiting.length * AVERAGE_SERVICE_MINUTES,
    nowServing: serving[0]?.queueCode ?? null,
    updatedAt: nowIso(),
    serving: serving.map((booking) => ({
      queueCode: booking.queueCode ?? "A-000",
      serviceName: booking.serviceName,
      barberName: booking.barberName,
      chairNumber: 1,
      startedAt: booking.updatedAt,
    })),
  };
}

export function isSlotAlreadyFull(timeSlot: string): boolean {
  // Slot 10:00 sengaja selalu penuh untuk menguji alur error 409 di mode mock.
  return timeSlot === "10:00";
}
