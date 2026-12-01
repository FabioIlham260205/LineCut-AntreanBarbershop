import type { Booking, BookingStatus, CreateBookingInput } from "@/types/booking";
import type { QueueStatus, QueueSummary } from "@/types/queue";

const AVERAGE_SERVICE_MINUTES = 20;
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

let queueSequence = 10;

const bookings = new Map<string, Booking>();

function nowIso(): string {
  return new Date().toISOString();
}

function randomCode(): string {
  let suffix = "";
  for (let index = 0; index < 5; index += 1) {
    suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return `LC-${suffix}`;
}

function uniqueCode(): string {
  let code = randomCode();
  while (bookings.has(code)) {
    code = randomCode();
  }
  return code;
}

function waitingBookings(): Booking[] {
  return [...bookings.values()]
    .filter((booking) => booking.status === "WAITING")
    .sort((left, right) => left.queueNumber - right.queueNumber);
}

function currentServingNumber(): number | null {
  const serving = [...bookings.values()]
    .filter((booking) => booking.status === "IN_SERVICE" || booking.status === "CALLED")
    .sort((left, right) => left.queueNumber - right.queueNumber);

  return serving[0]?.queueNumber ?? null;
}

function positionFor(booking: Booking): number {
  if (booking.status !== "WAITING") return 0;

  const waiting = waitingBookings();
  const index = waiting.findIndex((item) => item.queueNumber === booking.queueNumber);
  return index === -1 ? 0 : index + 1;
}

function refreshBooking(booking: Booking): Booking {
  const position = positionFor(booking);
  const updated: Booking = {
    ...booking,
    position,
    estimatedWaitMinutes: position * AVERAGE_SERVICE_MINUTES,
    updatedAt: nowIso(),
  };
  bookings.set(booking.code, updated);
  return updated;
}

function seedBooking(partial: {
  code: string;
  queueNumber: number;
  status: BookingStatus;
  customerName: string;
  phone: string;
  timeSlot: string;
  visitDate: string;
  minutesAgo: number;
}): void {
  const createdAt = new Date(Date.now() - partial.minutesAgo * 60_000).toISOString();
  const booking: Booking = {
    code: partial.code,
    queueNumber: partial.queueNumber,
    status: partial.status,
    position: 0,
    estimatedWaitMinutes: 0,
    customerName: partial.customerName,
    phone: partial.phone,
    visitDate: partial.visitDate,
    timeSlot: partial.timeSlot,
    createdAt,
    updatedAt: createdAt,
  };
  bookings.set(booking.code, booking);
}

function seed(): void {
  if (bookings.size > 0) return;

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });

  seedBooking({
    code: "LC-DEMO1",
    queueNumber: 8,
    status: "IN_SERVICE",
    customerName: "Raka",
    phone: "6281234567890",
    timeSlot: "13:00",
    visitDate: today,
    minutesAgo: 55,
  });
  seedBooking({
    code: "LC-DEMO2",
    queueNumber: 9,
    status: "CALLED",
    customerName: "Dimas",
    phone: "6281298765432",
    timeSlot: "13:30",
    visitDate: today,
    minutesAgo: 40,
  });
  seedBooking({
    code: "LC-DEMO3",
    queueNumber: 10,
    status: "WAITING",
    customerName: "Budi",
    phone: "6281211112222",
    timeSlot: "14:00",
    visitDate: today,
    minutesAgo: 20,
  });
  seedBooking({
    code: "LC-DEMO4",
    queueNumber: 11,
    status: "WAITING",
    customerName: "Yoga",
    phone: "6281233334444",
    timeSlot: "14:30",
    visitDate: today,
    minutesAgo: 10,
  });

  queueSequence = 11;
  [...bookings.values()].forEach(refreshBooking);
}

seed();

export function listBookings(): Booking[] {
  return [...bookings.values()];
}

export function findBooking(code: string): Booking | null {
  return bookings.get(code.trim().toUpperCase()) ?? null;
}

export function addBooking(input: CreateBookingInput): Booking {
  const booking: Booking = {
    code: uniqueCode(),
    queueNumber: (queueSequence += 1),
    status: "WAITING",
    position: waitingBookings().length + 1,
    estimatedWaitMinutes: (waitingBookings().length + 1) * AVERAGE_SERVICE_MINUTES,
    customerName: input.customerName,
    phone: input.phone,
    visitDate: input.visitDate,
    timeSlot: input.timeSlot,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };

  bookings.set(booking.code, booking);
  return refreshBooking(booking);
}

export function cancelMockBooking(code: string): Booking | { error: "NOT_FOUND" | "NOT_CANCELLABLE" } {
  const booking = findBooking(code);
  if (!booking) return { error: "NOT_FOUND" };
  if (booking.status !== "WAITING") return { error: "NOT_CANCELLABLE" };

  const cancelled: Booking = {
    ...booking,
    status: "CANCELLED",
    position: 0,
    estimatedWaitMinutes: 0,
    updatedAt: nowIso(),
  };

  bookings.set(cancelled.code, cancelled);
  return cancelled;
}

export function getMockQueue(code: string): QueueStatus | null {
  const booking = findBooking(code);
  if (!booking) return null;

  const refreshed = refreshBooking(booking);
  return {
    code: refreshed.code,
    queueNumber: refreshed.queueNumber,
    position: refreshed.position,
    waitingCount: waitingBookings().length,
    estimatedWaitMinutes: refreshed.estimatedWaitMinutes,
    status: refreshed.status,
    nowServing: currentServingNumber(),
    updatedAt: nowIso(),
  };
}

export function getMockQueueSummary(): QueueSummary {
  return {
    nowServing: currentServingNumber(),
    waitingCount: waitingBookings().length,
    updatedAt: nowIso(),
  };
}

export function isSlotAlreadyFull(timeSlot: string): boolean {
  // Slot 10:00 sengaja selalu penuh untuk menguji alur error 409 di mode mock.
  return timeSlot === "10:00";
}
