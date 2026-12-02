import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lt,
  ne,
  or,
  sql,
} from "drizzle-orm";

import { db, type DbClient } from "@/db";
import {
  auditLogs,
  barbers,
  bookings,
  counters,
  customers,
  notifications as notificationsTable,
  queues,
  services,
  type Queue,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import type { SessionPayload } from "@/lib/auth";
import {
  formatQueueCode,
  nextCounter,
  randomTrackingCode,
} from "@/lib/counters";
import { ApiError } from "@/lib/errors";
import { createNotification } from "@/lib/notifications";
import type { Pagination } from "@/lib/pagination";
import { paginated } from "@/lib/pagination";
import { getSettings } from "@/lib/settings";
import {
  ACTIVE_QUEUE_STATUSES,
  assertQueueTransition,
  parseQueueStatus,
  type QueueStatus,
} from "@/lib/status";
import {
  addMinutes,
  formatJakartaTime,
  minutesUntil,
  todayJakarta,
} from "@/lib/time";
import type { WalkInCreateInput } from "@/lib/validation";

type QueueWithRelations = Awaited<ReturnType<typeof getQueueOrThrow>>;

async function getQueueOrThrow(id: string) {
  const queue = await db.query.queues.findFirst({
    where: eq(queues.id, id),
    with: {
      customer: { columns: { passwordHash: false } },
      barber: true,
      service: true,
      booking: true,
    },
  });

  if (!queue) throw ApiError.notFound("Antrean tidak ditemukan.");
  return queue;
}

async function getQueueByCode(code: string) {
  const queue = await db.query.queues.findFirst({
    where: or(eq(queues.queueCode, code), eq(queues.trackingCode, code)),
    with: {
      customer: { columns: { passwordHash: false } },
      barber: true,
      service: true,
      booking: true,
    },
    // Queue codes repeat every day; prefer the most recent one.
    orderBy: [desc(queues.queueDate)],
  });

  if (!queue) throw ApiError.notFound("Antrean tidak ditemukan.");
  return queue;
}

function activeQueueCondition(queue: Queue) {
  const conditions = [
    eq(queues.queueDate, queue.queueDate),
    inArray(queues.status, [...ACTIVE_QUEUE_STATUSES]),
  ];

  if (queue.barberId) {
    conditions.push(eq(queues.barberId, queue.barberId));
  }

  return and(...conditions);
}

export async function getQueuePositionAndEstimate(queue: Queue) {
  if (!(ACTIVE_QUEUE_STATUSES as readonly string[]).includes(queue.status)) {
    return { position: 0, total: 0, estimatedWaitMinutes: 0 };
  }

  if (queue.status === "DILAYANI") {
    return { position: 1, total: 1, estimatedWaitMinutes: 0 };
  }

  const settings = await getSettings();
  const active = await db
    .select()
    .from(queues)
    .where(activeQueueCondition(queue))
    .orderBy(asc(queues.queueNumber));

  const index = active.findIndex((row) => row.id === queue.id);
  const ahead = index >= 0 ? active.slice(0, index) : [];
  const position = index >= 0 ? index + 1 : 1;

  const estimatedWaitMinutes =
    ahead.reduce(
      (total, row) => total + row.durationMinutes + settings.queue_rules.slotGapMinutes,
      0,
    ) || 0;

  return {
    position,
    total: active.length,
    estimatedWaitMinutes,
  };
}

function publicQueueView(
  queue: QueueWithRelations,
  position: { position: number; total: number; estimatedWaitMinutes: number },
) {
  return {
    queueCode: queue.queueCode,
    trackingCode: queue.trackingCode,
    status: queue.status,
    queueDate: queue.queueDate,
    source: queue.source,
    serviceName: queue.serviceName,
    barberName: queue.barber?.name ?? null,
    chairNumber: queue.barber?.chairNumber ?? null,
    position: position.position,
    total: position.total,
    estimatedWaitMinutes: position.estimatedWaitMinutes,
    calledAt: queue.calledAt,
    updatedAt: queue.updatedAt,
  };
}

export async function trackQueue(code: string, session: SessionPayload | null) {
  const queue = await getQueueByCode(code);
  const position = await getQueuePositionAndEstimate(queue);
  const isOwner =
    session?.kind === "CUSTOMER" && session.sub === queue.customerId;
  const isAdmin = session?.kind === "PROFILE";

  if (!isOwner && !isAdmin) {
    return { queue: publicQueueView(queue, position), canManage: false };
  }

  const notifications =
    isOwner || isAdmin
      ? await db
          .select()
          .from(notificationsTable)
          .where(eq(notificationsTable.queueId, queue.id))
          .orderBy(desc(notificationsTable.createdAt))
          .limit(10)
      : [];

  return {
    queue: {
      ...queue,
      position,
      notifications,
    },
    canManage: isAdmin,
  };
}

export async function createWalkIn(
  input: WalkInCreateInput,
  session: SessionPayload | null,
) {
  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, input.serviceId), eq(services.isActive, true)))
    .limit(1);

  if (!service) throw ApiError.notFound("Layanan tidak ditemukan atau tidak aktif.");

  let barber:
    | { id: string; name: string; chairNumber: number | null; isActive: boolean }
    | undefined;

  if (input.barberId) {
    const [row] = await db
      .select({
        id: barbers.id,
        name: barbers.name,
        chairNumber: barbers.chairNumber,
        isActive: barbers.isActive,
      })
      .from(barbers)
      .where(eq(barbers.id, input.barberId))
      .limit(1);
    if (!row?.isActive) throw ApiError.notFound("Barber tidak ditemukan atau tidak aktif.");
    barber = row;
  }

  let customer: { id: string; name: string; phone: string; hairNotes: string | null };

  if (session?.kind === "CUSTOMER") {
    const [row] = await db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        hairNotes: customers.hairNotes,
      })
      .from(customers)
      .where(eq(customers.id, session.sub))
      .limit(1);
    if (!row) throw ApiError.notFound("Pelanggan tidak ditemukan.");
    customer = row;
  } else {
    if (!input.name || !input.phone) {
      throw ApiError.badRequest(
        "Nama dan nomor telepon wajib diisi untuk walk-in tanpa akun.",
      );
    }

    const [existing] = await db
      .select({
        id: customers.id,
        name: customers.name,
        phone: customers.phone,
        hairNotes: customers.hairNotes,
      })
      .from(customers)
      .where(eq(customers.phone, input.phone))
      .limit(1);

    if (existing) {
      customer = existing;
    } else {
      const [created] = await db
        .insert(customers)
        .values({
          name: input.name,
          phone: input.phone,
          isRegistered: false,
        })
        .returning({
          id: customers.id,
          name: customers.name,
          phone: customers.phone,
          hairNotes: customers.hairNotes,
        });
      customer = created;
    }
  }

  const date = todayJakarta();

  const queue = await db.transaction(async (tx) => {
    const number = await nextCounter(tx, "QUEUE_DAILY", date);
    const queueCode = formatQueueCode(number);
    const trackingCode = randomTrackingCode();

    const [created] = await tx
      .insert(queues)
      .values({
        queueDate: date,
        queueNumber: number,
        queueCode,
        trackingCode,
        source: "WALK_IN",
        customerId: customer.id,
        barberId: barber?.id ?? null,
        serviceId: service.id,
        serviceName: service.name,
        durationMinutes: service.durationMinutes,
        price: service.price,
        status: "MENUNGGU",
        checkedInAt: new Date(),
        notes: input.notes ?? customer.hairNotes ?? null,
      })
      .returning();

    await createNotification(tx, {
      customerId: customer.id,
      queueId: created.id,
      type: "INFO",
      title: "Antrean Walk-in Dibuat",
      message: `Nomor antrean Anda ${queueCode} untuk ${service.name}. Silakan menunggu panggilan barber.`,
    });

    await writeAudit(tx, {
      actorType: session?.kind === "CUSTOMER" ? "CUSTOMER" : "SYSTEM",
      actorId: session?.kind === "CUSTOMER" ? session.sub : null,
      actorName: session?.kind === "CUSTOMER" ? session.name : customer.name,
      category: "QUEUE",
      action: "WALK_IN",
      entityType: "queue",
      entityId: created.id,
      description: `Membuat antrean walk-in ${queueCode}.`,
      newValues: { status: "MENUNGGU", queueCode },
    });

    return created;
  });

  return getQueueOrThrow(queue.id);
}

export async function getLivePreview() {
  const date = todayJakarta();
  const settings = await getSettings();

  const rows = await db
    .select()
    .from(queues)
    .where(
      and(
        eq(queues.queueDate, date),
        inArray(queues.status, [...ACTIVE_QUEUE_STATUSES]),
      ),
    )
    .orderBy(asc(queues.queueNumber));

  const waiting = rows.filter((row) => row.status === "MENUNGGU");
  const called = rows.filter((row) => row.status === "DIPANGGIL");
  const inService = rows.filter((row) => row.status === "DILAYANI");

  const [counter] = await db
    .select()
    .from(counters)
    .where(and(eq(counters.scope, "QUEUE_DAILY"), eq(counters.period, date)))
    .limit(1);

  const nextNumber = formatQueueCode((counter?.lastNumber ?? 0) + 1);

  const serving = await Promise.all(
    inService.map(async (row) => {
      const detail = await getQueueOrThrow(row.id);
      return {
        queueCode: row.queueCode,
        serviceName: row.serviceName,
        barberName: detail.barber?.name ?? null,
        chairNumber: detail.barber?.chairNumber ?? null,
        startedAt: row.startedAt,
      };
    }),
  );

  return {
    date,
    waitingCount: waiting.length,
    calledCount: called.length,
    inServiceCount: inService.length,
    nextNumber,
    estimatedWaitMinutes: waiting.reduce(
      (total, row) => total + row.durationMinutes + settings.queue_rules.slotGapMinutes,
      0,
    ),
    serving,
  };
}

export async function listAdminQueues(input: {
  date?: string;
  status?: string;
  barberId?: string;
  search?: string;
  pagination: Pagination;
}) {
  const date = input.date ?? todayJakarta();
  const conditions = [eq(queues.queueDate, date)];

  const status = parseQueueStatus(input.status);
  if (status) {
    conditions.push(eq(queues.status, status));
  }

  if (input.barberId) {
    conditions.push(eq(queues.barberId, input.barberId));
  }

  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(
      or(
        ilike(queues.queueCode, term),
        ilike(customers.name, term),
        ilike(customers.phone, term),
      )!,
    );
  }

  const where = and(...conditions);

  const [totalRow] = await db
    .select({ total: count() })
    .from(queues)
    .innerJoin(customers, eq(queues.customerId, customers.id))
    .where(where);

  const rows = await db
    .select({
      queue: queues,
      customerName: customers.name,
      customerPhone: customers.phone,
      barberName: barbers.name,
      chairNumber: barbers.chairNumber,
      serviceNameDb: services.name,
    })
    .from(queues)
    .innerJoin(customers, eq(queues.customerId, customers.id))
    .leftJoin(barbers, eq(queues.barberId, barbers.id))
    .innerJoin(services, eq(queues.serviceId, services.id))
    .where(where)
    .orderBy(asc(queues.queueNumber))
    .limit(input.pagination.pageSize)
    .offset(input.pagination.offset);

  return paginated(rows, totalRow.total, input.pagination);
}

export async function getAdminQueueDetail(id: string) {
  const queue = await getQueueOrThrow(id);

  const events = await db
    .select()
    .from(auditLogs)
    .where(and(eq(auditLogs.entityType, "queue"), eq(auditLogs.entityId, id)))
    .orderBy(desc(auditLogs.createdAt))
    .limit(30);

  return { ...queue, events };
}

async function ensureBarberAvailable(
  tx: DbClient,
  barberId: string,
  queueId: string,
) {
  const [row] = await tx
    .select({ total: count() })
    .from(queues)
    .where(
      and(
        eq(queues.barberId, barberId),
        eq(queues.status, "DILAYANI"),
        ne(queues.id, queueId),
      ),
    );

  if (row.total > 0) {
    throw ApiError.conflict(
      "BARBER_BUSY",
      "Barber tersebut masih melayani antrean lain.",
    );
  }
}

export async function callQueue(
  id: string,
  actor: SessionPayload,
  barberId?: string,
) {
  const queue = await getQueueOrThrow(id);
  assertQueueTransition(queue.status, "DIPANGGIL");

  const settings = await getSettings();

  const targetBarberId = barberId ?? queue.barberId;
  if (!targetBarberId) {
    throw ApiError.badRequest("Pilih barber sebelum memanggil antrean.");
  }

  const [barber] = await db
    .select()
    .from(barbers)
    .where(and(eq(barbers.id, targetBarberId), eq(barbers.isActive, true)))
    .limit(1);

  if (!barber) throw ApiError.notFound("Barber tidak ditemukan atau tidak aktif.");

  const updated = await db.transaction(async (tx) => {
    await ensureBarberAvailable(tx, targetBarberId, queue.id);

    const [row] = await tx
      .update(queues)
      .set({
        barberId: targetBarberId,
        status: "DIPANGGIL",
        calledAt: new Date(),
        callCount: sql`${queues.callCount} + 1`,
        handledBy: actor.sub,
        updatedAt: new Date(),
      })
      .where(eq(queues.id, queue.id))
      .returning();

    await createNotification(tx, {
      customerId: queue.customerId,
      queueId: queue.id,
      bookingId: queue.bookingId,
      type: "CALLED",
      title: "Giliran Anda Dipanggil!",
      message: `Nomor antrean ${queue.queueCode} dipanggil. Silakan menuju Kursi ${
        barber.chairNumber ?? "-"
      } (Barber ${barber.name}). Batas check-in ${
        settings.queue_rules.noShowGraceMinutes
      } menit.`,
    });

    await writeAudit(tx, {
      actorType: "PROFILE",
      actorId: actor.sub,
      actorName: actor.name,
      category: "QUEUE",
      action: "CALL",
      entityType: "queue",
      entityId: queue.id,
      description: `Memanggil antrean ${queue.queueCode} ke barber ${barber.name}.`,
      oldValues: { status: queue.status },
      newValues: { status: "DIPANGGIL", barberId: targetBarberId },
    });

    return row;
  });

  return getQueueOrThrow(updated.id);
}

export async function startQueue(id: string, actor: SessionPayload) {
  const queue = await getQueueOrThrow(id);
  assertQueueTransition(queue.status, "DILAYANI");

  if (!queue.barberId) {
    throw ApiError.badRequest("Antrean belum memiliki barber.");
  }

  const updated = await db.transaction(async (tx) => {
    await ensureBarberAvailable(tx, queue.barberId!, queue.id);

    const [row] = await tx
      .update(queues)
      .set({
        status: "DILAYANI",
        startedAt: new Date(),
        handledBy: actor.sub,
        updatedAt: new Date(),
      })
      .where(eq(queues.id, queue.id))
      .returning();

    await writeAudit(tx, {
      actorType: "PROFILE",
      actorId: actor.sub,
      actorName: actor.name,
      category: "QUEUE",
      action: "START",
      entityType: "queue",
      entityId: queue.id,
      description: `Memulai layanan antrean ${queue.queueCode}.`,
      oldValues: { status: queue.status },
      newValues: { status: "DILAYANI" },
    });

    return row;
  });

  return getQueueOrThrow(updated.id);
}

export async function finishQueue(id: string, actor: SessionPayload) {
  const queue = await getQueueOrThrow(id);
  assertQueueTransition(queue.status, "SELESAI");

  await db.transaction(async (tx) => {
    await tx
      .update(queues)
      .set({
        status: "SELESAI",
        finishedAt: new Date(),
        handledBy: actor.sub,
        updatedAt: new Date(),
      })
      .where(eq(queues.id, queue.id));

    if (queue.bookingId) {
      await tx
        .update(bookings)
        .set({ status: "SELESAI", updatedAt: new Date() })
        .where(eq(bookings.id, queue.bookingId));
    }

    await createNotification(tx, {
      customerId: queue.customerId,
      queueId: queue.id,
      bookingId: queue.bookingId,
      type: "INFO",
      title: "Layanan Selesai",
      message: `Layanan ${queue.serviceName} untuk antrean ${queue.queueCode} telah selesai. Silakan melakukan pembayaran di kasir.`,
    });

    await writeAudit(tx, {
      actorType: "PROFILE",
      actorId: actor.sub,
      actorName: actor.name,
      category: "QUEUE",
      action: "FINISH",
      entityType: "queue",
      entityId: queue.id,
      description: `Menyelesaikan antrean ${queue.queueCode}.`,
      oldValues: { status: queue.status },
      newValues: { status: "SELESAI" },
    });
  });

  return getQueueOrThrow(queue.id);
}

async function applyNoShow(
  queue: QueueWithRelations,
  actor: SessionPayload | null,
  reason: string,
) {
  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(queues)
      .set({
        status: "NO_SHOW",
        noShowAt: new Date(),
        handledBy: actor?.sub ?? null,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(queues.id, queue.id),
          eq(queues.status, queue.status as QueueStatus),
        ),
      )
      .returning({ id: queues.id });

    // Another request already changed the queue (for example a cron run).
    if (!updated) return;

    if (queue.bookingId) {
      await tx
        .update(bookings)
        .set({ status: "NO_SHOW", updatedAt: new Date() })
        .where(eq(bookings.id, queue.bookingId));
    }

    await createNotification(tx, {
      customerId: queue.customerId,
      queueId: queue.id,
      bookingId: queue.bookingId,
      type: "NO_SHOW",
      title: "Antrean Hangus (NO_SHOW)",
      message: `Antrean ${queue.queueCode} ditandai NO_SHOW. ${reason}`,
    });

    await writeAudit(tx, {
      actorType: actor ? "PROFILE" : "SYSTEM",
      actorId: actor?.sub ?? null,
      actorName: actor?.name ?? "Sistem",
      category: "QUEUE",
      action: "NO_SHOW",
      entityType: "queue",
      entityId: queue.id,
      description: reason,
      oldValues: { status: queue.status },
      newValues: { status: "NO_SHOW" },
    });
  });
}

export async function noShowQueue(id: string, actor: SessionPayload) {
  const queue = await getQueueOrThrow(id);
  assertQueueTransition(queue.status, "NO_SHOW");
  await applyNoShow(queue, actor, "Ditandai NO_SHOW oleh admin.");
  return getQueueOrThrow(queue.id);
}

export async function expireQueues() {
  const settings = await getSettings();
  const cutoff = addMinutes(new Date(), -settings.queue_rules.noShowGraceMinutes);

  const rows = await db
    .select()
    .from(queues)
    .where(and(eq(queues.status, "DIPANGGIL"), lt(queues.calledAt, cutoff)));

  for (const row of rows) {
    const queue = await getQueueOrThrow(row.id);
    await applyNoShow(
      queue,
      null,
      `Batas check-in ${settings.queue_rules.noShowGraceMinutes} menit terlewati.`,
    );
  }

  return { expired: rows.length };
}

export async function cancelQueue(
  id: string,
  reason: string | undefined,
  actor: SessionPayload,
  asAdmin: boolean,
) {
  const queue = await getQueueOrThrow(id);

  if (!asAdmin && queue.customerId !== actor.sub) {
    throw ApiError.notFound("Antrean tidak ditemukan.");
  }

  assertQueueTransition(queue.status, "DIBATALKAN");

  await db.transaction(async (tx) => {
    await tx
      .update(queues)
      .set({
        status: "DIBATALKAN",
        cancelledAt: new Date(),
        notes: reason ?? queue.notes,
        handledBy: asAdmin ? actor.sub : queue.handledBy,
        updatedAt: new Date(),
      })
      .where(eq(queues.id, queue.id));

    if (queue.bookingId) {
      await tx
        .update(bookings)
        .set({ status: "DIBATALKAN", cancelledAt: new Date(), updatedAt: new Date() })
        .where(eq(bookings.id, queue.bookingId));
    }

    await createNotification(tx, {
      customerId: queue.customerId,
      queueId: queue.id,
      bookingId: queue.bookingId,
      type: "CANCELLED",
      title: "Antrean Dibatalkan",
      message: `Antrean ${queue.queueCode} telah dibatalkan${reason ? `: ${reason}` : "."}`,
    });

    await writeAudit(tx, {
      actorType: asAdmin ? "PROFILE" : "CUSTOMER",
      actorId: actor.sub,
      actorName: actor.name,
      category: "QUEUE",
      action: "CANCEL",
      entityType: "queue",
      entityId: queue.id,
      description: `Membatalkan antrean ${queue.queueCode}.`,
      oldValues: { status: queue.status },
      newValues: { status: "DIBATALKAN", reason: reason ?? null },
    });
  });

  return getQueueOrThrow(queue.id);
}

export async function notifyTenMinutes(id: string, actor: SessionPayload) {
  const queue = await getQueueOrThrow(id);

  if (!(ACTIVE_QUEUE_STATUSES as readonly string[]).includes(queue.status)) {
    throw ApiError.conflict(
      "INVALID_STATUS",
      "Notifikasi 10 menit hanya untuk antrean aktif.",
    );
  }

  const position = await getQueuePositionAndEstimate(queue);

  await createNotification(db, {
    customerId: queue.customerId,
    queueId: queue.id,
    bookingId: queue.bookingId,
    type: "TEN_MINUTES",
    title: "10 Menit Lagi Menuju Giliran Anda",
    message: `${queue.queueCode}: ${position.position} antrean lagi. Mohon bersiap di ruang tunggu.`,
  });

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "NOTIFICATION",
    action: "SEND_TEN_MINUTES",
    entityType: "queue",
    entityId: queue.id,
    description: `Mengirim notifikasi 10 menit untuk ${queue.queueCode}.`,
  });

  return { sent: true };
}

export async function getActiveQueueForCustomer(customerId: string) {
  return db.query.queues.findFirst({
    where: and(
      eq(queues.customerId, customerId),
      inArray(queues.status, [...ACTIVE_QUEUE_STATUSES]),
    ),
    with: { barber: true, service: true, booking: true },
    orderBy: [desc(queues.createdAt)],
  });
}

export async function listCustomerQueues(customerId: string, limit = 20) {
  return db.query.queues.findMany({
    where: eq(queues.customerId, customerId),
    with: { barber: true, service: true, booking: true },
    orderBy: [desc(queues.createdAt)],
    limit,
  });
}

export async function countQueueToday(status: string) {
  const [row] = await db
    .select({ total: count() })
    .from(queues)
    .where(and(eq(queues.queueDate, todayJakarta()), eq(queues.status, status as QueueStatus)));
  return row.total;
}

export function queueWaitLabel(minutes: number): string {
  return minutes > 0 ? `~${minutes} menit` : "Sekarang";
}

export function queueCalledRemaining(queue: Queue): number | null {
  if (queue.status !== "DIPANGGIL" || !queue.calledAt) return null;
  return Math.max(0, 10 - minutesUntil(addMinutes(queue.calledAt, 10)));
}

export function formatQueueTime(date: Date | null): string | null {
  if (!date) return null;
  return `${formatJakartaTime(date)} WIB`;
}
