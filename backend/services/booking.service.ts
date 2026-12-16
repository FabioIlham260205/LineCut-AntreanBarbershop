import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  or,
  sql,
} from "drizzle-orm";

import { db } from "@/db";
import {
  barbers,
  bookings,
  customers,
  queues,
  services,
  type Booking,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import type { SessionPayload } from "@/lib/auth";
import {
  formatBookingCode,
  formatQueueCode,
  nextCounter,
  randomTrackingCode,
} from "@/lib/counters";
import { ApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import type { Pagination } from "@/lib/pagination";
import { paginated } from "@/lib/pagination";
import { toBookingDto } from "@/lib/serializers";
import { getSettings } from "@/lib/settings";
import {
  ACTIVE_BOOKING_STATUSES,
  assertBookingTransition,
  parseBookingStatus,
} from "@/lib/status";
import {
  addMinutes,
  formatJakartaDateTime,
  jakartaDateTime,
  jakartaDateString,
  jakartaRange,
  todayJakarta,
} from "@/lib/time";
import type { BookingCreateInput, GuestBookingCreateInput } from "@/lib/validation";
import { listSlots } from "./catalog.service";
import { findOrCreateCustomerByPhone } from "./customer.service";
import { getQueuePositionAndEstimate } from "./queue.service";

async function getBookingOrThrow(code: string) {
  const booking = await db.query.bookings.findFirst({
    where: eq(bookings.bookingCode, code),
    with: {
      customer: { columns: { passwordHash: false } },
      barber: true,
      service: true,
      queue: true,
    },
  });

  if (!booking) throw ApiError.notFound("Booking tidak ditemukan.");
  return booking;
}

/** Satu bentuk respons booking untuk semua route; posisi dihitung dari antreannya bila ada. */
async function toBookingDtoByCode(code: string) {
  const booking = await getBookingOrThrow(code);
  const position = booking.queue
    ? await getQueuePositionAndEstimate(booking.queue)
    : { position: 0, total: 0, estimatedWaitMinutes: 0 };

  return toBookingDto(booking, position);
}

async function assertBookingLimit(phone: string): Promise<void> {
  const settings = await getSettings();
  const [activeCount] = await db
    .select({ total: count() })
    .from(bookings)
    .innerJoin(customers, eq(bookings.customerId, customers.id))
    .where(
      and(
        eq(customers.phone, phone),
        inArray(bookings.status, [...ACTIVE_BOOKING_STATUSES]),
        gte(bookings.startAt, new Date()),
      ),
    );

  if (activeCount.total >= settings.queue_rules.maxActiveBookingPerPhone) {
    throw ApiError.conflict(
      "BOOKING_LIMIT",
      `Maksimal ${settings.queue_rules.maxActiveBookingPerPhone} booking aktif per nomor telepon.`,
    );
  }
}

export async function createBooking(
  customerId: string,
  input: BookingCreateInput,
  session: SessionPayload,
) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!customer) throw ApiError.notFound("Pelanggan tidak ditemukan.");
  if (!customer.isRegistered) {
    throw ApiError.forbidden("Silakan daftar akun terlebih dahulu untuk membuat booking.");
  }

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, input.serviceId), eq(services.isActive, true)))
    .limit(1);

  if (!service) throw ApiError.notFound("Layanan tidak ditemukan atau tidak aktif.");

  const [barber] = await db
    .select()
    .from(barbers)
    .where(and(eq(barbers.id, input.barberId), eq(barbers.isActive, true)))
    .limit(1);

  if (!barber) throw ApiError.notFound("Barber tidak ditemukan atau tidak aktif.");

  const startAt = new Date(input.startAt);
  if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
    throw ApiError.badRequest("Jadwal booking harus di masa depan.");
  }

  const date = jakartaDateString(startAt);
  const slots = await listSlots({
    date,
    barberId: input.barberId,
    serviceId: input.serviceId,
  });

  const isAvailable = slots.some(
    (slot) => new Date(slot.startAt).getTime() === startAt.getTime(),
  );
  if (!isAvailable) {
    throw ApiError.conflict(
      "SLOT_CONFLICT",
      "Slot tersebut tidak tersedia. Silakan pilih jam lain.",
    );
  }

  await assertBookingLimit(customer.phone);

  const endAt = addMinutes(startAt, service.durationMinutes);
  const year = Number(date.slice(0, 4));

  const booking = await db.transaction(async (tx) => {
    const number = await nextCounter(tx, "BOOKING_YEARLY", String(year));
    const bookingCode = formatBookingCode(year, number);

    const [created] = await tx
      .insert(bookings)
      .values({
        bookingCode,
        customerId: customer.id,
        barberId: barber.id,
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        startAt,
        endAt,
        status: "MENUNGGU_KONFIRMASI",
        notes: input.notes ?? customer.hairNotes ?? null,
      })
      .returning();

    await createNotification(tx, {
      customerId: customer.id,
      bookingId: created.id,
      type: "INFO",
      title: "Booking Berhasil Dibuat",
      message: `Booking ${bookingCode} untuk ${service.name} pada ${formatJakartaDateTime(
        startAt,
      )} WIB sudah dibuat dan menunggu konfirmasi admin.`,
    });

    await writeAudit(tx, {
      actorType: "CUSTOMER",
      actorId: customer.id,
      actorName: customer.name,
      category: "BOOKING",
      action: "CREATE",
      entityType: "booking",
      entityId: created.id,
      description: `Membuat booking ${bookingCode}.`,
      newValues: { status: created.status, startAt, barberId: barber.id },
    });

    return created;
  });

  return toBookingDtoByCode(booking.bookingCode);
}

/**
 * Guest booking (v1.0): creates the booking and its queue in one transaction.
 * The queue is created immediately because guests have no login/check-in step,
 * so the customer receives a queue number right away.
 */
export async function createGuestBooking(input: GuestBookingCreateInput) {
  const startAt = jakartaDateTime(input.visitDate, input.timeSlot);
  if (Number.isNaN(startAt.getTime()) || startAt.getTime() <= Date.now()) {
    throw ApiError.badRequest("Jadwal booking harus di masa depan.");
  }

  const [service] = input.serviceId
    ? await db
        .select()
        .from(services)
        .where(and(eq(services.id, input.serviceId), eq(services.isActive, true)))
        .limit(1)
    : await db
        .select()
        .from(services)
        .where(eq(services.isActive, true))
        .orderBy(services.sortOrder, services.name)
        .limit(1);

  if (!service) throw ApiError.notFound("Layanan tidak ditemukan atau tidak aktif.");

  const candidateBarbers = await db
    .select()
    .from(barbers)
    .where(
      input.barberId
        ? and(eq(barbers.id, input.barberId), eq(barbers.isActive, true))
        : eq(barbers.isActive, true),
    )
    .orderBy(barbers.chairNumber, barbers.name);

  if (candidateBarbers.length === 0) {
    throw ApiError.notFound("Barber tidak ditemukan atau tidak aktif.");
  }

  // Pick the first active barber that actually has the requested slot.
  let barber: (typeof candidateBarbers)[number] | undefined;
  for (const candidate of candidateBarbers) {
    const slots = await listSlots({
      date: input.visitDate,
      barberId: candidate.id,
      serviceId: service.id,
    });

    if (slots.some((slot) => new Date(slot.startAt).getTime() === startAt.getTime())) {
      barber = candidate;
      break;
    }
  }

  if (!barber) {
    throw ApiError.conflict(
      "SLOT_CONFLICT",
      "Slot tersebut tidak tersedia. Silakan pilih jam lain.",
    );
  }

  const customer = await findOrCreateCustomerByPhone({
    name: input.customerName,
    phone: input.phone,
    hairNotes: input.notes ?? null,
  });

  await assertBookingLimit(customer.phone);

  const endAt = addMinutes(startAt, service.durationMinutes);
  const year = Number(input.visitDate.slice(0, 4));
  const trackingCode = randomTrackingCode();

  const booking = await db.transaction(async (tx) => {
    const bookingNumber = await nextCounter(tx, "BOOKING_YEARLY", String(year));
    const bookingCode = formatBookingCode(year, bookingNumber);
    const queueNumber = await nextCounter(tx, "QUEUE_DAILY", input.visitDate);
    const queueCode = formatQueueCode(queueNumber);

    const [createdBooking] = await tx
      .insert(bookings)
      .values({
        bookingCode,
        customerId: customer.id,
        barberId: barber.id,
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        startAt,
        endAt,
        // A guest gets a queue immediately, so the booking is checked in.
        status: "CHECK_IN",
        confirmedAt: new Date(),
        notes: input.notes ?? customer.hairNotes ?? null,
      })
      .returning();

    const [createdQueue] = await tx
      .insert(queues)
      .values({
        queueDate: input.visitDate,
        queueNumber,
        queueCode,
        trackingCode,
        source: "BOOKING",
        bookingId: createdBooking.id,
        customerId: customer.id,
        barberId: barber.id,
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        status: "MENUNGGU",
        checkedInAt: new Date(),
        notes: createdBooking.notes,
      })
      .returning();

    await createNotification(tx, {
      customerId: customer.id,
      bookingId: createdBooking.id,
      queueId: createdQueue.id,
      type: "INFO",
      title: "Booking & Nomor Antrean Dibuat",
      message: `Nomor antrean Anda ${queueCode} untuk ${service.name} pada ${formatJakartaDateTime(
        startAt,
      )} WIB. Simpan kode booking ${bookingCode} dan kode tracking untuk membatalkan.`,
    });

    await writeAudit(tx, {
      actorType: "CUSTOMER",
      actorId: customer.id,
      actorName: customer.name,
      category: "BOOKING",
      action: "CREATE_GUEST",
      entityType: "booking",
      entityId: createdBooking.id,
      description: `Membuat booking guest ${bookingCode} dan antrean ${queueCode}.`,
      newValues: { status: "MENUNGGU", bookingCode, queueCode },
    });

    return createdBooking;
  });

  const created = await getBookingOrThrow(booking.bookingCode);
  const position = created.queue
    ? await getQueuePositionAndEstimate(created.queue)
    : { position: 0, total: 0, estimatedWaitMinutes: 0 };

  return toBookingDto(created, position);
}

/**
 * Authorizes a booking detail request by customer session, admin session, or
 * the guest tracking code. Always returns the canonical booking DTO.
 */
export async function getBookingDetail(
  code: string,
  options: {
    session?: SessionPayload | null;
    trackingCode?: string | null;
  } = {},
) {
  const booking = await getBookingOrThrow(code);
  const isOwner =
    options.session?.kind === "CUSTOMER" && options.session.sub === booking.customerId;
  const isAdmin = options.session?.kind === "PROFILE";
  const trackingMatches =
    Boolean(options.trackingCode) &&
    booking.queue?.trackingCode === options.trackingCode;

  if (!isOwner && !isAdmin && !trackingMatches) {
    throw ApiError.notFound("Booking tidak ditemukan.");
  }

  const position = booking.queue
    ? await getQueuePositionAndEstimate(booking.queue)
    : { position: 0, total: 0, estimatedWaitMinutes: 0 };

  return toBookingDto(booking, position);
}

export async function cancelGuestBooking(
  code: string,
  trackingCode: string,
  reason: string | undefined,
) {
  const booking = await getBookingOrThrow(code);

  if (!booking.queue || booking.queue.trackingCode !== trackingCode) {
    throw ApiError.notFound("Booking tidak ditemukan.");
  }

  if (!(ACTIVE_BOOKING_STATUSES as readonly string[]).includes(booking.status)) {
    throw ApiError.conflict("INVALID_STATUS", "Booking ini tidak dapat dibatalkan.");
  }

  const settings = await getSettings();
  const deadline = addMinutes(
    booking.startAt,
    -settings.queue_rules.cancellationDeadlineMinutes,
  );
  if (Date.now() > deadline.getTime()) {
    throw ApiError.conflict(
      "CANCELLATION_DEADLINE",
      `Pembatalan hanya dapat dilakukan maksimal ${settings.queue_rules.cancellationDeadlineMinutes} menit sebelum jadwal.`,
    );
  }

  await db.transaction(async (tx) => {
    await tx
      .update(bookings)
      .set({
        status: "DIBATALKAN",
        cancelledAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id));

    await tx
      .update(queues)
      .set({
        status: "DIBATALKAN",
        cancelledAt: new Date(),
        notes: reason ?? booking.queue?.notes ?? null,
        updatedAt: new Date(),
      })
      .where(eq(queues.id, booking.queue!.id));

    await createNotification(tx, {
      customerId: booking.customerId,
      bookingId: booking.id,
      queueId: booking.queue!.id,
      type: "CANCELLED",
      title: "Booking Dibatalkan",
      message: `Booking ${booking.bookingCode} telah dibatalkan${reason ? `: ${reason}` : "."}`,
    });

    await writeAudit(tx, {
      actorType: "CUSTOMER",
      actorId: booking.customerId,
      actorName: booking.customer.name,
      category: "BOOKING",
      action: "CANCEL_GUEST",
      entityType: "booking",
      entityId: booking.id,
      description: `Membatalkan booking guest ${booking.bookingCode}.`,
      oldValues: { status: booking.status },
      newValues: { status: "DIBATALKAN", reason: reason ?? null },
    });
  });

  const updated = await getBookingOrThrow(code);
  return toBookingDto(updated, { position: 0, total: 0, estimatedWaitMinutes: 0 });
}

export async function getBookingByCode(code: string, customerId?: string) {
  const booking = await getBookingOrThrow(code);
  if (customerId && booking.customerId !== customerId) {
    throw ApiError.notFound("Booking tidak ditemukan.");
  }
  return booking;
}

export async function cancelBooking(
  code: string,
  reason: string | undefined,
  actor: SessionPayload,
  asAdmin: boolean,
) {
  const booking = await getBookingOrThrow(code);

  if (!asAdmin && booking.customerId !== actor.sub) {
    throw ApiError.notFound("Booking tidak ditemukan.");
  }

  if (!(ACTIVE_BOOKING_STATUSES as readonly string[]).includes(booking.status)) {
    throw ApiError.conflict("INVALID_STATUS", "Booking ini tidak dapat dibatalkan.");
  }

  if (!asAdmin) {
    const settings = await getSettings();
    const deadline = addMinutes(
      booking.startAt,
      -settings.queue_rules.cancellationDeadlineMinutes,
    );
    if (Date.now() > deadline.getTime()) {
      throw ApiError.conflict(
        "CANCELLATION_DEADLINE",
        `Pembatalan hanya dapat dilakukan maksimal ${settings.queue_rules.cancellationDeadlineMinutes} menit sebelum jadwal.`,
      );
    }
  }

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(bookings)
      .set({
        status: "DIBATALKAN",
        cancelledAt: new Date(),
        cancelledBy: asAdmin ? actor.sub : null,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id))
      .returning();

    if (booking.queue) {
      await tx
        .update(queues)
        .set({
          status: "DIBATALKAN",
          cancelledAt: new Date(),
          notes: reason ?? booking.queue.notes,
          updatedAt: new Date(),
        })
        .where(eq(queues.id, booking.queue.id));
    }

    await createNotification(tx, {
      customerId: booking.customerId,
      bookingId: booking.id,
      queueId: booking.queue?.id ?? null,
      type: "CANCELLED",
      title: "Booking Dibatalkan",
      message: `Booking ${booking.bookingCode} telah dibatalkan${
        reason ? `: ${reason}` : "."
      }`,
    });

    await writeAudit(tx, {
      actorType: asAdmin ? "PROFILE" : "CUSTOMER",
      actorId: actor.sub,
      actorName: actor.name,
      category: "BOOKING",
      action: "CANCEL",
      entityType: "booking",
      entityId: booking.id,
      description: `Membatalkan booking ${booking.bookingCode}.`,
      oldValues: { status: booking.status },
      newValues: { status: "DIBATALKAN", reason: reason ?? null },
    });

    return row;
  });

  return toBookingDtoByCode(booking.bookingCode);
}

export async function confirmBooking(code: string, actor: SessionPayload) {
  const booking = await getBookingOrThrow(code);
  assertBookingTransition(booking.status, "TERKONFIRMASI");

  const updated = await db.transaction(async (tx) => {
    const [row] = await tx
      .update(bookings)
      .set({
        status: "TERKONFIRMASI",
        confirmedAt: new Date(),
        confirmedBy: actor.sub,
        updatedAt: new Date(),
      })
      .where(eq(bookings.id, booking.id))
      .returning();

    await createNotification(tx, {
      customerId: booking.customerId,
      bookingId: booking.id,
      type: "BOOKING_CONFIRMED",
      title: "Booking Terkonfirmasi",
      message: `Booking ${booking.bookingCode} untuk ${booking.serviceName} pada ${formatJakartaDateTime(
        booking.startAt,
      )} WIB telah dikonfirmasi.`,
    });

    await writeAudit(tx, {
      actorType: "PROFILE",
      actorId: actor.sub,
      actorName: actor.name,
      category: "BOOKING",
      action: "CONFIRM",
      entityType: "booking",
      entityId: booking.id,
      description: `Mengonfirmasi booking ${booking.bookingCode}.`,
      oldValues: { status: booking.status },
      newValues: { status: "TERKONFIRMASI" },
    });

    return row;
  });

  return toBookingDtoByCode(code);
}

export async function checkInBooking(code: string, actor: SessionPayload) {
  const booking = await getBookingOrThrow(code);

  if (booking.status !== "TERKONFIRMASI") {
    throw ApiError.conflict(
      "INVALID_STATUS",
      "Booking harus berstatus TERKONFIRMASI sebelum check-in.",
    );
  }

  if (booking.queue) {
    throw ApiError.conflict("ALREADY_CHECKED_IN", "Booking ini sudah memiliki antrean.");
  }

  const date = todayJakarta();
  if (jakartaDateString(booking.startAt) !== date) {
    throw ApiError.conflict(
      "CHECK_IN_DATE",
      "Check-in antrean hanya dapat dilakukan pada hari jadwal booking.",
    );
  }

  const queue = await db.transaction(async (tx) => {
    const number = await nextCounter(tx, "QUEUE_DAILY", date);
    const queueCode = `A-${String(number).padStart(3, "0")}`;
    const trackingCode = randomTrackingCode();

    const [created] = await tx
      .insert(queues)
      .values({
        queueDate: date,
        queueNumber: number,
        queueCode,
        trackingCode,
        source: "BOOKING",
        bookingId: booking.id,
        customerId: booking.customerId,
        barberId: booking.barberId,
        serviceId: booking.serviceId,
        serviceName: booking.serviceName,
        durationMinutes: booking.durationMinutes,
        price: booking.price,
        status: "MENUNGGU",
        checkedInAt: new Date(),
        notes: booking.notes,
      })
      .returning();

    await tx
      .update(bookings)
      .set({ status: "CHECK_IN", updatedAt: new Date() })
      .where(eq(bookings.id, booking.id));

    await createNotification(tx, {
      customerId: booking.customerId,
      bookingId: booking.id,
      queueId: created.id,
      type: "INFO",
      title: "Check-in Berhasil",
      message: `Nomor antrean Anda ${queueCode}. Silakan menunggu panggilan barber.`,
    });

    await writeAudit(tx, {
      actorType: "PROFILE",
      actorId: actor.sub,
      actorName: actor.name,
      category: "QUEUE",
      action: "CHECK_IN",
      entityType: "queue",
      entityId: created.id,
      description: `Check-in booking ${booking.bookingCode} menjadi antrean ${queueCode}.`,
      newValues: { status: "MENUNGGU", queueCode },
    });

    return created;
  });

  return toBookingDtoByCode(booking.bookingCode);
}

export async function listAdminBookings(input: {
  from?: string;
  to?: string;
  status?: string;
  search?: string;
  pagination: Pagination;
}) {
  const from = input.from ?? todayJakarta();
  const to = input.to ?? from;
  const range = jakartaRange(from, to);

  const conditions = [gte(bookings.startAt, range.start), lt(bookings.startAt, range.end)];

  const status = parseBookingStatus(input.status);
  if (status) {
    conditions.push(eq(bookings.status, status));
  }

  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(
      or(
        ilike(bookings.bookingCode, term),
        ilike(customers.name, term),
        ilike(customers.phone, term),
      )!,
    );
  }

  const where = and(...conditions);

  const [totalRow] = await db
    .select({ total: count() })
    .from(bookings)
    .innerJoin(customers, eq(bookings.customerId, customers.id))
    .where(where);

  const rows = await db.query.bookings.findMany({
    where,
    with: {
      customer: { columns: { passwordHash: false } },
      barber: true,
      service: true,
      queue: true,
    },
    orderBy: [desc(bookings.startAt)],
    limit: input.pagination.pageSize,
    offset: input.pagination.offset,
  });

  // shortcut: posisi/estimasi antrean di daftar admin diisi 0, hitung per baris saat kolomnya ditampilkan
  const items = rows.map((row) =>
    toBookingDto(row, { position: 0, total: 0, estimatedWaitMinutes: 0 }),
  );

  return paginated(items, totalRow.total, input.pagination);
}

export async function getAdminBooking(code: string) {
  return toBookingDtoByCode(code);
}

export async function listCustomerBookings(customerId: string, limit = 20) {
  return db.query.bookings.findMany({
    where: eq(bookings.customerId, customerId),
    with: { barber: true, service: true, queue: true },
    orderBy: [desc(bookings.startAt)],
    limit,
  });
}

export async function countActiveBookingsForCustomer(customerId: string) {
  const [row] = await db
    .select({ total: count() })
    .from(bookings)
    .where(
      and(
        eq(bookings.customerId, customerId),
        inArray(bookings.status, [...ACTIVE_BOOKING_STATUSES]),
        gte(bookings.startAt, new Date()),
      ),
    );
  return row.total;
}

export async function hasBookingConflict(barberId: string, startAt: Date, endAt: Date) {
  const [row] = await db
    .select({ total: count() })
    .from(bookings)
    .where(
      and(
        eq(bookings.barberId, barberId),
        inArray(bookings.status, [...ACTIVE_BOOKING_STATUSES]),
        sql`tstzrange(${bookings.startAt}, ${bookings.endAt}) && tstzrange(${startAt.toISOString()}, ${endAt.toISOString()})`,
      ),
    );
  return row.total > 0;
}
