import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  isNull,
  lt,
  or,
} from "drizzle-orm";

import { db } from "@/db";
import {
  bookings,
  customers,
  notifications,
  queues,
  type Booking,
  type Queue,
} from "@/db/schema";
import { ApiError, isPostgresError } from "@/lib/errors";
import type { Pagination } from "@/lib/pagination";
import { paginated } from "@/lib/pagination";
import { ACTIVE_BOOKING_STATUSES } from "@/lib/status";
import { addDays, jakartaRange, todayJakarta } from "@/lib/time";
import {
  getActiveQueueForCustomer,
  getQueuePositionAndEstimate,
  listCustomerQueues,
} from "./queue.service";

function withoutPassword<T extends { passwordHash?: string | null }>(row: T) {
  const { passwordHash: _passwordHash, ...rest } = row;
  return rest;
}

type CustomerIdentity = {
  id: string;
  name: string;
  phone: string;
  hairNotes: string | null;
};

/**
 * Finds a customer by phone or creates a guest (unregistered) customer.
 * Used by guest booking and walk-in. When the customer later registers,
 * the registration flow adopts the same row because `customers.phone` is unique.
 */
export async function findOrCreateCustomerByPhone(input: {
  name: string;
  phone: string;
  hairNotes?: string | null;
}): Promise<CustomerIdentity> {
  const selectIdentity = {
    id: customers.id,
    name: customers.name,
    phone: customers.phone,
    hairNotes: customers.hairNotes,
  };

  const [existing] = await db
    .select(selectIdentity)
    .from(customers)
    .where(eq(customers.phone, input.phone))
    .limit(1);

  if (existing) return existing;

  try {
    const [created] = await db
      .insert(customers)
      .values({
        name: input.name,
        phone: input.phone,
        hairNotes: input.hairNotes ?? null,
        isRegistered: false,
      })
      .returning(selectIdentity);
    return created;
  } catch (error) {
    // Another request may have created the same phone concurrently.
    if (isPostgresError(error) && error.code === "23505") {
      const [row] = await db
        .select(selectIdentity)
        .from(customers)
        .where(eq(customers.phone, input.phone))
        .limit(1);
      if (row) return row;
    }
    throw error;
  }
}

export async function getCustomerProfile(customerId: string) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!customer) throw ApiError.notFound("Pelanggan tidak ditemukan.");
  return withoutPassword(customer);
}

export async function updateCustomerProfile(
  customerId: string,
  input: { name?: string; email?: string; hairNotes?: string | null },
) {
  if (input.email) {
    const [existing] = await db
      .select({ id: customers.id })
      .from(customers)
      .where(eq(customers.email, input.email))
      .limit(1);

    if (existing && existing.id !== customerId) {
      throw ApiError.conflict("EMAIL_USED", "Email sudah digunakan akun lain.");
    }
  }

  const [updated] = await db
    .update(customers)
    .set({
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.hairNotes !== undefined ? { hairNotes: input.hairNotes } : {}),
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customerId))
    .returning();

  if (!updated) throw ApiError.notFound("Pelanggan tidak ditemukan.");
  return withoutPassword(updated);
}

export async function getCustomerDashboard(customerId: string) {
  const activeQueue = await getActiveQueueForCustomer(customerId);

  const activeBooking = await db.query.bookings.findFirst({
    where: and(
      eq(bookings.customerId, customerId),
      gte(bookings.startAt, new Date()),
      or(
        eq(bookings.status, "MENUNGGU_KONFIRMASI"),
        eq(bookings.status, "TERKONFIRMASI"),
        eq(bookings.status, "CHECK_IN"),
      ),
    ),
    with: { barber: true, service: true, queue: true },
    orderBy: [asc(bookings.startAt)],
  });

  const recentBookings = await db.query.bookings.findMany({
    where: eq(bookings.customerId, customerId),
    with: { barber: true, service: true },
    orderBy: [desc(bookings.startAt)],
    limit: 5,
  });

  const recentQueues = await listCustomerQueues(customerId, 5);

  const recent = [
    ...recentBookings.map((booking) => ({
      kind: "BOOKING" as const,
      code: booking.bookingCode,
      date: booking.startAt,
      serviceName: booking.serviceName,
      barberName: booking.barber?.name ?? null,
      type: "Booking",
      status: booking.status,
      price: booking.price,
    })),
    ...recentQueues.map((queue) => ({
      kind: "QUEUE" as const,
      code: queue.queueCode,
      date: queue.checkedInAt ?? queue.createdAt,
      serviceName: queue.serviceName,
      barberName: queue.barber?.name ?? null,
      type: queue.source === "WALK_IN" ? "Walk-in" : "Booking",
      status: queue.status,
      price: queue.price,
    })),
  ]
    .sort((a, b) => b.date.getTime() - a.date.getTime())
    .slice(0, 5);

  const [unreadRow] = await db
    .select({ total: count() })
    .from(notifications)
    .where(
      and(
        eq(notifications.customerId, customerId),
        eq(notifications.channel, "IN_APP"),
        isNull(notifications.readAt),
      ),
    );

  const queueWithEstimate = activeQueue
    ? {
        ...activeQueue,
        ...(await getQueuePositionAndEstimate(activeQueue)),
      }
    : null;

  return {
    activeQueue: queueWithEstimate,
    activeBooking,
    recent,
    unreadNotificationCount: unreadRow.total,
  };
}

export async function getCustomerHistory(
  customerId: string,
  input: { from?: string; to?: string; status?: string; type?: string },
) {
  const from = input.from ?? addDays(todayJakarta(), -30);
  const to = input.to ?? todayJakarta();
  const range = jakartaRange(from, to);

  const bookingRows = await db.query.bookings.findMany({
    where: and(
      eq(bookings.customerId, customerId),
      gte(bookings.startAt, range.start),
      lt(bookings.startAt, range.end),
    ),
    with: { barber: true, service: true },
    orderBy: [desc(bookings.startAt)],
  });

  const queueRows = await db.query.queues.findMany({
    where: and(
      eq(queues.customerId, customerId),
      gte(queues.createdAt, range.start),
      lt(queues.createdAt, range.end),
    ),
    with: { barber: true, service: true },
    orderBy: [desc(queues.createdAt)],
  });

  const items = [
    ...bookingRows.map((booking) => ({
      kind: "BOOKING" as const,
      id: booking.id,
      code: booking.bookingCode,
      date: booking.startAt,
      serviceName: booking.serviceName,
      barberName: booking.barber?.name ?? null,
      type: "Booking",
      status: booking.status,
      price: booking.price,
    })),
    ...queueRows.map((queue) => ({
      kind: "QUEUE" as const,
      id: queue.id,
      code: queue.queueCode,
      date: queue.checkedInAt ?? queue.createdAt,
      serviceName: queue.serviceName,
      barberName: queue.barber?.name ?? null,
      type: queue.source === "WALK_IN" ? "Walk-in" : "Booking",
      status: queue.status,
      price: queue.price,
    })),
  ]
    .filter((item) => (input.status ? item.status === input.status : true))
    .filter((item) => (input.type ? item.type.toLowerCase() === input.type.toLowerCase() : true))
    .sort((a, b) => b.date.getTime() - a.date.getTime());

  return items;
}

export async function listCustomerNotifications(
  customerId: string,
  input: { unread?: boolean; pagination: Pagination },
) {
  const conditions = [
    eq(notifications.customerId, customerId),
    eq(notifications.channel, "IN_APP"),
  ];

  if (input.unread) conditions.push(isNull(notifications.readAt));

  const where = and(...conditions);

  const [totalRow] = await db
    .select({ total: count() })
    .from(notifications)
    .where(where);

  const rows = await db
    .select()
    .from(notifications)
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(input.pagination.pageSize)
    .offset(input.pagination.offset);

  return paginated(rows, totalRow.total, input.pagination);
}

export async function markNotificationRead(customerId: string, id: string) {
  const [updated] = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, id), eq(notifications.customerId, customerId)))
    .returning();

  if (!updated) throw ApiError.notFound("Notifikasi tidak ditemukan.");
  return updated;
}

export async function adminListCustomers(input: {
  search?: string;
  pagination: Pagination;
}) {
  const conditions = [];
  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(
      or(
        ilike(customers.name, term),
        ilike(customers.phone, term),
        ilike(customers.email, term),
      )!,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db.select({ total: count() }).from(customers).where(where);

  const rows = await db
    .select({
      customer: customers,
      bookingCount: count(bookings.id),
    })
    .from(customers)
    .leftJoin(bookings, eq(bookings.customerId, customers.id))
    .where(where)
    .groupBy(customers.id)
    .orderBy(desc(customers.createdAt))
    .limit(input.pagination.pageSize)
    .offset(input.pagination.offset);

  return paginated(
    rows.map((row) => ({
      ...withoutPassword(row.customer),
      bookingCount: row.bookingCount,
    })),
    totalRow.total,
    input.pagination,
  );
}

export async function adminGetCustomer(id: string) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);

  if (!customer) throw ApiError.notFound("Pelanggan tidak ditemukan.");

  const bookingRows = await db.query.bookings.findMany({
    where: eq(bookings.customerId, id),
    with: { barber: true, service: true },
    orderBy: [desc(bookings.startAt)],
    limit: 50,
  });

  const queueRows = await db.query.queues.findMany({
    where: eq(queues.customerId, id),
    with: { barber: true, service: true },
    orderBy: [desc(queues.createdAt)],
    limit: 50,
  });

  return {
    customer: withoutPassword(customer),
    bookings: bookingRows,
    queues: queueRows,
  };
}

export type CustomerBooking = Booking;
export type CustomerQueue = Queue;
