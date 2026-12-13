import type { BookingStatus, QueueSource, QueueStatus } from "@linecut/shared";
import { mockBarbers } from "@/mocks/admin-data";
import { mockServices } from "@/mocks/catalog-data";
import type {
  AdminQueueAction,
  AdminQueueActionInput,
  AdminQueueBarber,
  AdminQueueBooking,
  AdminQueueCustomer,
  AdminQueueDetail,
  AdminQueueEvent,
  AdminQueueRecord,
  AdminQueueService,
  AdminQueueSummary,
} from "@/types/admin-queue";

const ACTOR_ID = "a0000000-0000-4000-8000-000000000002";
const ACTOR_NAME = "Andi Pratama";
const ACTIVE_QUEUE_STATUSES: QueueStatus[] = ["MENUNGGU", "DIPANGGIL", "DILAYANI"];

const QUEUE_TRANSITIONS: Record<QueueStatus, QueueStatus[]> = {
  MENUNGGU: ["DIPANGGIL", "DIBATALKAN", "NO_SHOW"],
  DIPANGGIL: ["DIPANGGIL", "DILAYANI", "NO_SHOW", "DIBATALKAN"],
  DILAYANI: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
  NO_SHOW: [],
};

interface MockAdminQueueEntry {
  queue: AdminQueueRecord;
  customer: AdminQueueCustomer;
  barber: AdminQueueBarber | null;
  service: AdminQueueService;
  booking: AdminQueueBooking | null;
  events: AdminQueueEvent[];
}

interface SeedEntryInput {
  queueNumber: number;
  status: QueueStatus;
  customerName: string;
  phone: string;
  email?: string | null;
  serviceIndex: number;
  barberIndex: number | null;
  source: QueueSource;
  bookingCode?: string;
  minutesAgo: number;
  notes?: string | null;
}

function todayJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function isoMinutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function addMinutes(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();
}

function toQueueBarber(barber: (typeof mockBarbers)[number]): AdminQueueBarber {
  return {
    id: barber.id,
    name: barber.name,
    specialty: barber.specialty,
    photoUrl: barber.photoUrl,
    chairNumber: barber.chairNumber,
    rating: barber.rating,
    isActive: barber.isActive,
    createdAt: barber.createdAt,
    updatedAt: barber.updatedAt,
  };
}

function resolveBarber(entry: MockAdminQueueEntry): AdminQueueBarber | null {
  if (!entry.queue.barberId) return null;

  const live = mockBarbers.find((barber) => barber.id === entry.queue.barberId);
  return live ? toQueueBarber(live) : entry.barber;
}

function event(
  entry: MockAdminQueueEntry,
  input: {
    action: string;
    description: string;
    minutesAgo: number;
    category?: string;
    actorType?: string;
    actorId?: string | null;
    actorName?: string | null;
    oldValues?: unknown;
    newValues?: unknown;
  },
): AdminQueueEvent {
  return {
    id: crypto.randomUUID(),
    actorType: input.actorType ?? "PROFILE",
    actorId: input.actorId === undefined ? ACTOR_ID : input.actorId,
    actorName: input.actorName === undefined ? ACTOR_NAME : input.actorName,
    category: input.category ?? "QUEUE",
    action: input.action,
    entityType: "queue",
    entityId: entry.queue.id,
    description: input.description,
    oldValues: input.oldValues ?? null,
    newValues: input.newValues ?? null,
    createdAt: isoMinutesAgo(input.minutesAgo),
  };
}

function seedEntry(input: SeedEntryInput): MockAdminQueueEntry {
  const today = todayJakarta();
  const service = mockServices[input.serviceIndex] ?? mockServices[0];
  const barber = input.barberIndex === null ? null : mockBarbers[input.barberIndex];
  const queueId = `e0000000-0000-4000-8000-${String(input.queueNumber).padStart(12, "0")}`;
  const customerId = `c1000000-0000-4000-8000-${String(input.queueNumber).padStart(12, "0")}`;
  const createdAt = isoMinutesAgo(input.minutesAgo);
  const called = ["DIPANGGIL", "DILAYANI", "SELESAI", "NO_SHOW"].includes(input.status)
    ? isoMinutesAgo(Math.max(1, input.minutesAgo - 5))
    : null;
  const started = ["DILAYANI", "SELESAI"].includes(input.status)
    ? isoMinutesAgo(Math.max(1, input.minutesAgo - 10))
    : null;
  const finished = input.status === "SELESAI" ? isoMinutesAgo(Math.max(1, input.minutesAgo - 30)) : null;
  const cancelled = input.status === "DIBATALKAN" ? isoMinutesAgo(Math.max(1, input.minutesAgo - 5)) : null;
  const noShow = input.status === "NO_SHOW" ? isoMinutesAgo(Math.max(1, input.minutesAgo - 5)) : null;
  const updatedAt = finished ?? cancelled ?? noShow ?? started ?? called ?? createdAt;
  const trackingCode = `TRK-ADM${String(input.queueNumber).padStart(2, "0")}`;
  const queueCode = `A-${String(input.queueNumber).padStart(3, "0")}`;

  const bookingStatus: BookingStatus =
    input.status === "SELESAI"
      ? "SELESAI"
      : input.status === "DIBATALKAN"
        ? "DIBATALKAN"
        : input.status === "NO_SHOW"
          ? "NO_SHOW"
          : "CHECK_IN";

  const customer: AdminQueueCustomer = {
    id: customerId,
    name: input.customerName,
    phone: input.phone,
    email: input.email ?? null,
    isRegistered: Boolean(input.email),
    hairNotes: null,
    lastLoginAt: null,
    createdAt: "2026-10-01T04:00:00.000Z",
    updatedAt: createdAt,
  };

  const queueService: AdminQueueService = { ...service };

  const queue: AdminQueueRecord = {
    id: queueId,
    queueDate: today,
    queueNumber: input.queueNumber,
    queueCode,
    trackingCode,
    source: input.source,
    bookingId: input.bookingCode ? `f0000000-0000-4000-8000-${String(input.queueNumber).padStart(12, "0")}` : null,
    customerId,
    barberId: barber?.id ?? null,
    serviceId: service.id,
    serviceName: service.name,
    durationMinutes: service.durationMinutes,
    price: service.price,
    status: input.status,
    checkedInAt: input.status === "DIBATALKAN" ? null : createdAt,
    calledAt: called,
    startedAt: started,
    finishedAt: finished,
    cancelledAt: cancelled,
    noShowAt: noShow,
    callCount: called ? 1 : 0,
    estimatedStartAt: addMinutes(createdAt, 20),
    handledBy: called ? ACTOR_ID : null,
    notes: input.notes ?? null,
    createdAt,
    updatedAt,
  };

  const entry: MockAdminQueueEntry = {
    queue,
    customer,
    barber: barber ? toQueueBarber(barber) : null,
    service: queueService,
    booking: null,
    events: [],
  };

  entry.booking = input.bookingCode
    ? {
        id: queue.bookingId!,
        bookingCode: input.bookingCode,
        customerId,
        barberId: barber?.id ?? mockBarbers[0].id,
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        startAt: createdAt,
        endAt: addMinutes(createdAt, service.durationMinutes),
        status: bookingStatus,
        notes: null,
        createdAt,
        updatedAt,
      }
    : null;

  entry.events.push(
    event(entry, {
      action: "CREATE",
      actorType: "SYSTEM",
      actorId: null,
      actorName: null,
      description: `Antrean ${queueCode} dibuat dari ${input.source === "BOOKING" ? "booking" : "walk-in"}.`,
      minutesAgo: input.minutesAgo,
      newValues: { status: "MENUNGGU" },
    }),
  );

  if (called) {
    entry.events.push(
      event(entry, {
        action: "CALL",
        description: `Memanggil antrean ${queueCode}${barber ? ` ke barber ${barber.name}` : ""}.`,
        minutesAgo: Math.max(1, input.minutesAgo - 5),
        oldValues: { status: "MENUNGGU" },
        newValues: { status: "DIPANGGIL", barberId: barber?.id ?? null },
      }),
    );
  }

  if (started) {
    entry.events.push(
      event(entry, {
        action: "START",
        description: `Mulai melayani antrean ${queueCode}.`,
        minutesAgo: Math.max(1, input.minutesAgo - 10),
        oldValues: { status: "DIPANGGIL" },
        newValues: { status: "DILAYANI" },
      }),
    );
  }

  if (finished) {
    entry.events.push(
      event(entry, {
        action: "FINISH",
        description: `Menyelesaikan layanan antrean ${queueCode}.`,
        minutesAgo: Math.max(1, input.minutesAgo - 30),
        oldValues: { status: "DILAYANI" },
        newValues: { status: "SELESAI" },
      }),
    );
  }

  if (cancelled) {
    entry.events.push(
      event(entry, {
        action: "CANCEL",
        description: `Membatalkan antrean ${queueCode}.`,
        minutesAgo: Math.max(1, input.minutesAgo - 5),
        oldValues: { status: "MENUNGGU" },
        newValues: { status: "DIBATALKAN" },
      }),
    );
  }

  if (noShow) {
    entry.events.push(
      event(entry, {
        action: "NO_SHOW",
        description: `Menandai antrean ${queueCode} tidak hadir.`,
        minutesAgo: Math.max(1, input.minutesAgo - 5),
        oldValues: { status: "DIPANGGIL" },
        newValues: { status: "NO_SHOW" },
      }),
    );
  }

  if (ACTIVE_QUEUE_STATUSES.includes(input.status) && input.status === "MENUNGGU") {
    entry.events.push(
      event(entry, {
        action: "SEND_TEN_MINUTES",
        category: "NOTIFICATION",
        description: `Mengirim notifikasi 10 menit untuk ${queueCode}.`,
        minutesAgo: Math.max(1, input.minutesAgo - 2),
      }),
    );
  }

  return entry;
}

function seedEntries(): MockAdminQueueEntry[] {
  return [
    seedEntry({
      queueNumber: 8,
      status: "DILAYANI",
      customerName: "Raka Pratama",
      phone: "6281234567890",
      email: "raka@email.com",
      serviceIndex: 0,
      barberIndex: 0,
      source: "BOOKING",
      bookingCode: "LC-2026-008",
      minutesAgo: 60,
    }),
    seedEntry({
      queueNumber: 9,
      status: "DIPANGGIL",
      customerName: "Dimas Saputra",
      phone: "6281298765432",
      serviceIndex: 1,
      barberIndex: 1,
      source: "BOOKING",
      bookingCode: "LC-2026-009",
      minutesAgo: 45,
    }),
    seedEntry({
      queueNumber: 10,
      status: "MENUNGGU",
      customerName: "Budi Santoso",
      phone: "6281211112222",
      serviceIndex: 0,
      barberIndex: null,
      source: "WALK_IN",
      minutesAgo: 30,
    }),
    seedEntry({
      queueNumber: 11,
      status: "MENUNGGU",
      customerName: "Yoga Pratama",
      phone: "6281233334444",
      serviceIndex: 2,
      barberIndex: 2,
      source: "WALK_IN",
      minutesAgo: 20,
    }),
    seedEntry({
      queueNumber: 12,
      status: "MENUNGGU",
      customerName: "Siti Aisyah",
      phone: "6281355551111",
      email: "siti@email.com",
      serviceIndex: 0,
      barberIndex: null,
      source: "WALK_IN",
      minutesAgo: 10,
    }),
    seedEntry({
      queueNumber: 7,
      status: "SELESAI",
      customerName: "Fajar Nugroho",
      phone: "6281377778888",
      serviceIndex: 0,
      barberIndex: 0,
      source: "BOOKING",
      bookingCode: "LC-2026-007",
      minutesAgo: 90,
    }),
    seedEntry({
      queueNumber: 6,
      status: "NO_SHOW",
      customerName: "Aldi Firmansyah",
      phone: "6281399990000",
      serviceIndex: 1,
      barberIndex: 1,
      source: "WALK_IN",
      minutesAgo: 110,
    }),
    seedEntry({
      queueNumber: 5,
      status: "DIBATALKAN",
      customerName: "Bayu Setiawan",
      phone: "6281312121212",
      serviceIndex: 2,
      barberIndex: null,
      source: "WALK_IN",
      minutesAgo: 130,
      notes: "Pelanggan tidak jadi datang.",
    }),
  ];
}

let entries: MockAdminQueueEntry[] = seedEntries();

export function resetMockAdminQueues(): void {
  entries = seedEntries();
}

function toSummary(entry: MockAdminQueueEntry): AdminQueueSummary {
  const barber = resolveBarber(entry);
  return {
    queue: entry.queue,
    customerName: entry.customer.name,
    customerPhone: entry.customer.phone,
    barberName: barber?.name ?? null,
    chairNumber: barber?.chairNumber ?? null,
    serviceNameDb: entry.service.name,
  };
}

export function listMockAdminQueues(input: {
  date?: string;
  status?: string;
  barberId?: string;
  search?: string;
}): AdminQueueSummary[] {
  const date = input.date ?? todayJakarta();
  const term = input.search?.trim().toLowerCase();

  return entries
    .filter((entry) => entry.queue.queueDate === date)
    .filter((entry) => !input.status || entry.queue.status === input.status)
    .filter((entry) => !input.barberId || entry.queue.barberId === input.barberId)
    .filter(
      (entry) =>
        !term ||
        entry.queue.queueCode.toLowerCase().includes(term) ||
        entry.customer.name.toLowerCase().includes(term) ||
        entry.customer.phone.toLowerCase().includes(term),
    )
    .sort((left, right) => left.queue.queueNumber - right.queue.queueNumber)
    .map(toSummary);
}

export function getMockAdminQueueDetail(id: string): AdminQueueDetail | null {
  const entry = entries.find((candidate) => candidate.queue.id === id);
  if (!entry) return null;

  return {
    ...entry.queue,
    customer: entry.customer,
    barber: resolveBarber(entry),
    service: entry.service,
    booking: entry.booking,
    events: entry.events
      .map((item, index) => ({ item, index }))
      .sort(
        (left, right) =>
          right.item.createdAt.localeCompare(left.item.createdAt) ||
          right.index - left.index,
      )
      .map(({ item }) => item),
  };
}

export type MockAdminQueueActionError =
  | "NOT_FOUND"
  | "INVALID_TRANSITION"
  | "INVALID_STATUS"
  | "BARBER_REQUIRED"
  | "BARBER_NOT_FOUND"
  | "BARBER_BUSY";

export type MockAdminQueueActionResult =
  | { entry: MockAdminQueueEntry }
  | { error: MockAdminQueueActionError };

function pushEvent(
  entry: MockAdminQueueEntry,
  action: string,
  description: string,
  oldValues: unknown,
  newValues: unknown,
  category = "QUEUE",
): void {
  entry.events.push({
    id: crypto.randomUUID(),
    actorType: "PROFILE",
    actorId: ACTOR_ID,
    actorName: ACTOR_NAME,
    category,
    action,
    entityType: "queue",
    entityId: entry.queue.id,
    description,
    oldValues,
    newValues,
    createdAt: new Date().toISOString(),
  });
}

export function applyMockAdminQueueAction(
  id: string,
  action: AdminQueueAction,
  input: AdminQueueActionInput = {},
): MockAdminQueueActionResult {
  const entry = entries.find((candidate) => candidate.queue.id === id);
  if (!entry) return { error: "NOT_FOUND" };

  const now = new Date().toISOString();
  const previousStatus = entry.queue.status;

  if (action === "notify") {
    if (!ACTIVE_QUEUE_STATUSES.includes(previousStatus)) {
      return { error: "INVALID_STATUS" };
    }

    pushEvent(
      entry,
      "SEND_TEN_MINUTES",
      `Mengirim notifikasi 10 menit untuk ${entry.queue.queueCode}.`,
      null,
      null,
      "NOTIFICATION",
    );
    return { entry };
  }

  const nextStatus: QueueStatus =
    action === "call"
      ? "DIPANGGIL"
      : action === "start"
        ? "DILAYANI"
        : action === "finish"
          ? "SELESAI"
          : action === "no-show"
            ? "NO_SHOW"
            : "DIBATALKAN";

  if (!QUEUE_TRANSITIONS[previousStatus].includes(nextStatus)) {
    return { error: "INVALID_TRANSITION" };
  }

  if (action === "call") {
    const barberId = input.barberId ?? entry.queue.barberId;
    if (!barberId) return { error: "BARBER_REQUIRED" };

    const barber = mockBarbers.find(
      (candidate) => candidate.id === barberId && candidate.isActive,
    );
    if (!barber) return { error: "BARBER_NOT_FOUND" };

    const busy = entries.some(
      (candidate) =>
        candidate.queue.id !== entry.queue.id &&
        candidate.queue.barberId === barber.id &&
        candidate.queue.status === "DILAYANI",
    );
    if (busy) return { error: "BARBER_BUSY" };

    entry.queue.barberId = barber.id;
    entry.barber = toQueueBarber(barber);
    entry.queue.calledAt = now;
    entry.queue.callCount += 1;
    entry.queue.handledBy = ACTOR_ID;
    entry.queue.status = "DIPANGGIL";
    entry.queue.updatedAt = now;

    pushEvent(
      entry,
      "CALL",
      `Memanggil antrean ${entry.queue.queueCode} ke barber ${barber.name}.`,
      { status: previousStatus },
      { status: "DIPANGGIL", barberId: barber.id },
    );

    return { entry };
  }

  if (action === "start") {
    entry.queue.startedAt = now;
  } else if (action === "finish") {
    entry.queue.finishedAt = now;
  } else if (action === "no-show") {
    entry.queue.noShowAt = now;
  } else {
    entry.queue.cancelledAt = now;
    entry.queue.notes = input.reason?.trim() || entry.queue.notes;
    if (entry.booking) {
      entry.booking.status = "DIBATALKAN";
      entry.booking.updatedAt = now;
    }
  }

  entry.queue.status = nextStatus;
  entry.queue.handledBy = ACTOR_ID;
  entry.queue.updatedAt = now;

  const ACTION_COPY: Record<Exclude<AdminQueueAction, "call" | "notify">, string> = {
    start: `Mulai melayani antrean ${entry.queue.queueCode}.`,
    finish: `Menyelesaikan layanan antrean ${entry.queue.queueCode}.`,
    "no-show": `Menandai antrean ${entry.queue.queueCode} tidak hadir.`,
    cancel: `Membatalkan antrean ${entry.queue.queueCode}.`,
  };

  pushEvent(
    entry,
    action === "no-show" ? "NO_SHOW" : action.toUpperCase(),
    ACTION_COPY[action],
    { status: previousStatus },
    { status: nextStatus, reason: input.reason?.trim() || null },
  );

  return { entry };
}
