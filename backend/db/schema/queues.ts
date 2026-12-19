import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { barbers } from "./barbers";
import { bookings } from "./bookings";
import { customers } from "./customers";
import { queueSource, queueStatus } from "./enums";
import { profiles } from "./profiles";
import { services } from "./services";

export const queues = pgTable(
  "queues",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    queueDate: date("queue_date").notNull(),
    queueNumber: integer("queue_number").notNull(),
    // Queue codes reset daily (A-001, A-002, ...), so uniqueness is per date.
    queueCode: varchar("queue_code", { length: 20 }).notNull(),
    trackingCode: varchar("tracking_code", { length: 30 }).notNull().unique(),
    source: queueSource("source").notNull(),
    bookingId: uuid("booking_id")
      .unique()
      .references(() => bookings.id, { onDelete: "restrict" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    barberId: uuid("barber_id").references(() => barbers.id, {
      onDelete: "set null",
    }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    serviceName: varchar("service_name", { length: 100 }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    price: integer("price").notNull(),
    status: queueStatus("status").notNull().default("MENUNGGU"),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    calledAt: timestamp("called_at", { withTimezone: true }),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    noShowAt: timestamp("no_show_at", { withTimezone: true }),
    callCount: integer("call_count").notNull().default(0),
    estimatedStartAt: timestamp("estimated_start_at", { withTimezone: true }),
    handledBy: uuid("handled_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("queues_date_number_unique").on(table.queueDate, table.queueNumber),
    uniqueIndex("queues_date_code_unique").on(table.queueDate, table.queueCode),
    index("queues_queue_code_idx").on(table.queueCode),
    uniqueIndex("queues_one_serving_per_barber")
      .on(table.barberId, table.queueDate)
      .where(sql`${table.status} = 'DILAYANI'`),
    index("queues_date_status_idx").on(table.queueDate, table.status),
    index("queues_barber_date_status_idx").on(
      table.barberId,
      table.queueDate,
      table.status,
    ),
    index("queues_customer_idx").on(table.customerId),
    index("queues_tracking_code_idx").on(table.trackingCode),
    check("queues_number_check", sql`${table.queueNumber} > 0`),
    check("queues_duration_check", sql`${table.durationMinutes} > 0`),
    check("queues_price_check", sql`${table.price} >= 0`),
    check(
      "queues_source_booking_check",
      sql`(${table.source} = 'BOOKING') = (${table.bookingId} IS NOT NULL)`,
    ),
    check("queues_call_count_check", sql`${table.callCount} >= 0`),
  ],
);

export type Queue = typeof queues.$inferSelect;
export type NewQueue = typeof queues.$inferInsert;
