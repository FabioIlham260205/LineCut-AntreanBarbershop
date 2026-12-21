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
  lte,
  or,
  sql,
} from "drizzle-orm";

import { db } from "@/db";
import {
  auditLogs,
  barbers,
  bookings,
  customers,
  notifications,
  profiles,
  queues,
  services,
  type Barber,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { hashPassword, type SessionPayload } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { sendPushToCustomer } from "@/lib/notifications";
import type { Pagination } from "@/lib/pagination";
import { paginated } from "@/lib/pagination";
import {
  addDays,
  dateTimeToMinutes,
  formatJakartaDateTime,
  jakartaDayRange,
  jakartaRange,
  todayJakarta,
} from "@/lib/time";
import type { z } from "zod";
import type {
  barberCreateSchema,
  staffCreateSchema,
  staffUpdateSchema,
} from "@/lib/validation";

type BarberInput = z.infer<typeof barberCreateSchema>;
type StaffCreateInput = z.infer<typeof staffCreateSchema>;
type StaffUpdateInput = z.infer<typeof staffUpdateSchema>;

function withoutPassword<T extends { passwordHash?: string | null }>(row: T) {
  const { passwordHash: _passwordHash, ...rest } = row;
  return rest;
}

export async function getAdminDashboard(date = todayJakarta()) {
  const range = jakartaDayRange(date);

  const [
    bookingTotalRow,
    queueTotalRow,
    waitingRow,
    inServiceRow,
    completedRow,
    noShowRow,
    walkInRow,
    bookingQueueRow,
  ] = await Promise.all([
    db
      .select({ total: count() })
      .from(bookings)
      .where(and(gte(bookings.startAt, range.start), lt(bookings.startAt, range.end))),
    db
      .select({ total: count() })
      .from(queues)
      .where(eq(queues.queueDate, date)),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.status, "MENUNGGU"))),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.status, "DILAYANI"))),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.status, "SELESAI"))),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.status, "NO_SHOW"))),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.source, "WALK_IN"))),
    db
      .select({ total: count() })
      .from(queues)
      .where(and(eq(queues.queueDate, date), eq(queues.source, "BOOKING"))),
  ]);

  const bookingRows = await db
    .select({ startAt: bookings.startAt })
    .from(bookings)
    .where(and(gte(bookings.startAt, range.start), lt(bookings.startAt, range.end)));

  const queueRows = await db
    .select({ createdAt: queues.createdAt, source: queues.source })
    .from(queues)
    .where(eq(queues.queueDate, date));

  const hourly = Array.from({ length: 12 }, (_, index) => {
    const hour = 10 + index;
    return {
      hour: `${String(hour).padStart(2, "0")}:00`,
      bookings: 0,
      walkIns: 0,
    };
  });

  for (const row of bookingRows) {
    const hour = Math.floor(dateTimeToMinutes(row.startAt) / 60);
    const bucket = hourly.find((item) => item.hour === `${String(hour).padStart(2, "0")}:00`);
    if (bucket) bucket.bookings += 1;
  }

  for (const row of queueRows) {
    if (row.source !== "WALK_IN") continue;
    const hour = Math.floor(dateTimeToMinutes(row.createdAt) / 60);
    const bucket = hourly.find((item) => item.hour === `${String(hour).padStart(2, "0")}:00`);
    if (bucket) bucket.walkIns += 1;
  }

  const barberRows = await db
    .select()
    .from(barbers)
    .where(eq(barbers.isActive, true))
    .orderBy(asc(barbers.chairNumber));

  const servingRows = await db
    .select({
      barberId: queues.barberId,
      queueCode: queues.queueCode,
      serviceName: queues.serviceName,
      startedAt: queues.startedAt,
    })
    .from(queues)
    .where(and(eq(queues.queueDate, date), eq(queues.status, "DILAYANI")));

  const barberStatus = barberRows.map((barber) => {
    const serving = servingRows.find((row) => row.barberId === barber.id);
    return {
      id: barber.id,
      name: barber.name,
      chairNumber: barber.chairNumber,
      specialty: barber.specialty,
      status: serving ? "DILAYANI" : "TERSEDIA",
      currentQueueCode: serving?.queueCode ?? null,
      currentService: serving?.serviceName ?? null,
      startedAt: serving?.startedAt ?? null,
    };
  });

  const nextQueues = await db
    .select({
      queue: queues,
      customerName: customers.name,
      barberName: barbers.name,
    })
    .from(queues)
    .innerJoin(customers, eq(queues.customerId, customers.id))
    .leftJoin(barbers, eq(queues.barberId, barbers.id))
    .where(
      and(
        eq(queues.queueDate, date),
        inArray(queues.status, ["MENUNGGU", "DIPANGGIL"]),
      ),
    )
    .orderBy(asc(queues.queueNumber))
    .limit(5);

  const activity = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(8);

  return {
    date,
    totals: {
      bookings: bookingTotalRow[0].total,
      queues: queueTotalRow[0].total,
      walkIns: walkInRow[0].total,
      bookingQueues: bookingQueueRow[0].total,
      waiting: waitingRow[0].total,
      inService: inServiceRow[0].total,
      completed: completedRow[0].total,
      noShow: noShowRow[0].total,
    },
    hourly,
    barberStatus,
    nextQueues,
    activity,
  };
}

export async function listBarbersWithStats() {
  const monthStart = `${todayJakarta().slice(0, 7)}-01`;

  const rows = await db
    .select({
      barber: barbers,
      completedThisMonth: count(queues.id),
    })
    .from(barbers)
    .leftJoin(
      queues,
      and(
        eq(queues.barberId, barbers.id),
        eq(queues.status, "SELESAI"),
        gte(queues.queueDate, monthStart),
      ),
    )
    .groupBy(barbers.id)
    .orderBy(asc(barbers.chairNumber), asc(barbers.name));

  return rows.map((row) => ({
    ...row.barber,
    completedThisMonth: row.completedThisMonth,
  }));
}

export async function createBarber(input: BarberInput, actor: SessionPayload) {
  const [created] = await db
    .insert(barbers)
    .values({
      name: input.name,
      specialty: input.specialty ?? null,
      photoUrl: input.photoUrl ?? null,
      chairNumber: input.chairNumber ?? null,
      rating: input.rating ?? 0,
      schedule: input.schedule ?? [],
      leaveStart: input.leaveStart ?? null,
      leaveEnd: input.leaveEnd ?? null,
      isActive: input.isActive ?? true,
    })
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "BARBER",
    action: "CREATE",
    entityType: "barber",
    entityId: created.id,
    description: `Menambahkan barber ${created.name}.`,
    newValues: created,
  });

  return created;
}

export async function updateBarber(
  id: string,
  input: Partial<BarberInput>,
  actor: SessionPayload,
) {
  const [existing] = await db.select().from(barbers).where(eq(barbers.id, id)).limit(1);
  if (!existing) throw ApiError.notFound("Barber tidak ditemukan.");

  const [updated] = await db
    .update(barbers)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.specialty !== undefined ? { specialty: input.specialty } : {}),
      ...(input.photoUrl !== undefined ? { photoUrl: input.photoUrl } : {}),
      ...(input.chairNumber !== undefined ? { chairNumber: input.chairNumber } : {}),
      ...(input.rating !== undefined ? { rating: input.rating } : {}),
      ...(input.schedule !== undefined ? { schedule: input.schedule } : {}),
      ...(input.leaveStart !== undefined ? { leaveStart: input.leaveStart } : {}),
      ...(input.leaveEnd !== undefined ? { leaveEnd: input.leaveEnd } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      updatedAt: new Date(),
    })
    .where(eq(barbers.id, id))
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "BARBER",
    action: "UPDATE",
    entityType: "barber",
    entityId: id,
    description: `Memperbarui data barber ${updated.name}.`,
    oldValues: existing,
    newValues: updated,
  });

  return updated;
}

export async function listStaff() {
  const rows = await db
    .select()
    .from(profiles)
    .where(inArray(profiles.role, ["ADMIN", "STAFF"]))
    .orderBy(asc(profiles.fullName));

  return rows.map(withoutPassword);
}

export async function createStaff(
  input: StaffCreateInput,
  actor: SessionPayload,
) {
  if (input.role === "ADMIN") {
    throw ApiError.badRequest("Akun Admin dibuat melalui Manajemen Admin.");
  }

  const [existing] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.email, input.email))
    .limit(1);

  if (existing) throw ApiError.conflict("EMAIL_USED", "Email sudah terdaftar.");

  const [created] = await db
    .insert(profiles)
    .values({
      fullName: input.fullName,
      email: input.email,
      role: "STAFF",
      shift: input.shift ?? null,
      passwordHash: null,
      isActive: input.isActive ?? true,
      createdBy: actor.sub,
    })
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "STAFF",
    action: "CREATE",
    entityType: "profile",
    entityId: created.id,
    description: `Menambahkan staff ${created.fullName}.`,
  });

  return withoutPassword(created);
}

export async function updateStaff(
  id: string,
  input: StaffUpdateInput,
  actor: SessionPayload,
) {
  if (input.role === "ADMIN") {
    throw ApiError.badRequest("Akun Admin dikelola melalui Manajemen Admin.");
  }

  const [existing] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, id), eq(profiles.role, "STAFF")))
    .limit(1);

  if (!existing) throw ApiError.notFound("Staff tidak ditemukan.");

  const passwordHash = input.password
    ? await hashPassword(input.password)
    : undefined;

  const [updated] = await db
    .update(profiles)
    .set({
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.shift !== undefined ? { shift: input.shift } : {}),
      ...(input.role !== undefined ? { role: input.role } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      ...(passwordHash !== undefined ? { passwordHash } : {}),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, id))
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "STAFF",
    action: "UPDATE",
    entityType: "profile",
    entityId: id,
    description: `Memperbarui staff ${updated.fullName}.`,
    oldValues: withoutPassword(existing),
    newValues: withoutPassword(updated),
  });

  return withoutPassword(updated);
}

export async function listAdminNotifications(input: {
  status?: string;
  search?: string;
  pagination: Pagination;
}) {
  const conditions = [];
  if (input.status) {
    if (!["TERJADWAL", "TERKIRIM", "GAGAL"].includes(input.status)) {
      throw ApiError.badRequest("Status notifikasi tidak valid.");
    }
    conditions.push(
      eq(
        notifications.status,
        input.status as "TERJADWAL" | "TERKIRIM" | "GAGAL",
      ),
    );
  }
  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(
      or(ilike(customers.name, term), ilike(queues.queueCode, term))!,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db
    .select({ total: count() })
    .from(notifications)
    .innerJoin(customers, eq(notifications.customerId, customers.id))
    .leftJoin(queues, eq(notifications.queueId, queues.id))
    .where(where);

  const rows = await db
    .select({
      notification: notifications,
      customerName: customers.name,
      queueCode: queues.queueCode,
    })
    .from(notifications)
    .innerJoin(customers, eq(notifications.customerId, customers.id))
    .leftJoin(queues, eq(notifications.queueId, queues.id))
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(input.pagination.pageSize)
    .offset(input.pagination.offset);

  return paginated(rows, totalRow.total, input.pagination);
}

export async function resendNotification(id: string, actor: SessionPayload) {
  const [notification] = await db
    .select()
    .from(notifications)
    .where(eq(notifications.id, id))
    .limit(1);

  if (!notification) throw ApiError.notFound("Notifikasi tidak ditemukan.");

  if (notification.channel === "WHATSAPP") {
    throw ApiError.badRequest("Kanal WhatsApp tidak didukung.");
  }

  const status: "TERKIRIM" | "GAGAL" =
    notification.channel === "WEB_PUSH"
      ? (await sendPushToCustomer(notification.customerId, notification)).sent > 0
        ? "TERKIRIM"
        : "GAGAL"
      : "TERKIRIM";

  const [updated] = await db
    .update(notifications)
    .set({
      status,
      sentAt: status === "TERKIRIM" ? new Date() : null,
      retryCount: sql`${notifications.retryCount} + 1`,
    })
    .where(eq(notifications.id, id))
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "NOTIFICATION",
    action: "RESEND",
    entityType: "notification",
    entityId: id,
    description: `Mengirim ulang notifikasi ${notification.type}.`,
  });

  return updated;
}

export async function getAdminReports(from: string, to: string) {
  const range = jakartaRange(from, to);

  const [bookingTotal] = await db
    .select({ total: count() })
    .from(bookings)
    .where(and(gte(bookings.startAt, range.start), lt(bookings.startAt, range.end)));

  const [queueTotals] = await db
    .select({
      total: count(),
      walkIn: sql<number>`(count(*) filter (where ${queues.source} = 'WALK_IN'))::int`,
      completed: sql<number>`(count(*) filter (where ${queues.status} = 'SELESAI'))::int`,
      cancelled: sql<number>`(count(*) filter (where ${queues.status} = 'DIBATALKAN' and ${queues.source} = 'WALK_IN'))::int`,
      noShow: sql<number>`(count(*) filter (where ${queues.status} = 'NO_SHOW'))::int`,
    })
    .from(queues)
    .where(and(gte(queues.queueDate, from), lte(queues.queueDate, to)));

  const [bookingCancelled] = await db
    .select({ total: count() })
    .from(bookings)
    .where(
      and(
        gte(bookings.startAt, range.start),
        lt(bookings.startAt, range.end),
        eq(bookings.status, "DIBATALKAN"),
      ),
    );

  const perBarber = await db
    .select({
      barberId: barbers.id,
      name: barbers.name,
      chairNumber: barbers.chairNumber,
      bookingCount: sql<number>`count(distinct ${bookings.id})::int`,
      walkInCount: sql<number>`(count(distinct ${queues.id}) filter (where ${queues.source} = 'WALK_IN'))::int`,
      completedCount: sql<number>`(count(distinct ${queues.id}) filter (where ${queues.status} = 'SELESAI'))::int`,
      avgDurationMinutes: sql<number>`coalesce(avg(extract(epoch from (${queues.finishedAt} - ${queues.startedAt})) / 60) filter (where ${queues.status} = 'SELESAI'), 0)`,
    })
    .from(barbers)
    .leftJoin(
      bookings,
      and(
        eq(bookings.barberId, barbers.id),
        gte(bookings.startAt, range.start),
        lt(bookings.startAt, range.end),
      ),
    )
    .leftJoin(
      queues,
      and(
        eq(queues.barberId, barbers.id),
        gte(queues.queueDate, from),
        lte(queues.queueDate, to),
      ),
    )
    .groupBy(barbers.id)
    .orderBy(asc(barbers.chairNumber), asc(barbers.name));

  return {
    period: { from, to },
    totals: {
      bookings: bookingTotal.total,
      walkIns: queueTotals.walkIn,
      completed: queueTotals.completed,
      cancellations: Number(queueTotals.cancelled) + bookingCancelled.total,
      noShow: queueTotals.noShow,
      queues: queueTotals.total,
    },
    perBarber: perBarber.map((row) => ({
      ...row,
      bookingCount: Number(row.bookingCount),
      walkInCount: Number(row.walkInCount),
      completedCount: Number(row.completedCount),
      avgDurationMinutes: Math.round(Number(row.avgDurationMinutes)),
    })),
  };
}

export async function exportAdminReportsCsv(from: string, to: string) {
  const report = await getAdminReports(from, to);
  const lines = [
    "Barber,Booking,Walk-in,Selesai,Rata-rata Durasi (menit)",
    ...report.perBarber.map((row) =>
      [
        JSON.stringify(row.name),
        row.bookingCount,
        row.walkInCount,
        row.completedCount,
        row.avgDurationMinutes,
      ].join(","),
    ),
  ];

  return lines.join("\n");
}

export type StaffRow = Awaited<ReturnType<typeof listStaff>>[number];
export type BarberRow = Barber;
