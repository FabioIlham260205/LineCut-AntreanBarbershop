import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { barbers } from "./barbers";
import { customers } from "./customers";
import { bookingStatus } from "./enums";
import { profiles } from "./profiles";
import { services } from "./services";

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bookingCode: varchar("booking_code", { length: 20 }).notNull().unique(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    barberId: uuid("barber_id")
      .notNull()
      .references(() => barbers.id, { onDelete: "restrict" }),
    serviceId: uuid("service_id")
      .notNull()
      .references(() => services.id, { onDelete: "restrict" }),
    // Snapshots keep historical bookings stable when a service is edited.
    serviceName: varchar("service_name", { length: 100 }).notNull(),
    durationMinutes: integer("duration_minutes").notNull(),
    price: integer("price").notNull(),
    startAt: timestamp("start_at", { withTimezone: true }).notNull(),
    endAt: timestamp("end_at", { withTimezone: true }).notNull(),
    status: bookingStatus("status").notNull().default("MENUNGGU_KONFIRMASI"),
    notes: text("notes"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    confirmedBy: uuid("confirmed_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    cancelledBy: uuid("cancelled_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("bookings_barber_start_idx").on(table.barberId, table.startAt),
    index("bookings_customer_idx").on(table.customerId),
    index("bookings_status_start_idx").on(table.status, table.startAt),
    check("bookings_duration_check", sql`${table.durationMinutes} > 0`),
    check("bookings_price_check", sql`${table.price} >= 0`),
    check("bookings_time_check", sql`${table.endAt} > ${table.startAt}`),
    check(
      "bookings_code_check",
      sql`${table.bookingCode} ~ '^LC-[0-9]{4}-[0-9]{3,}$'`,
    ),
  ],
);

// The no-overlap exclusion constraint is added in a custom SQL migration
// because Drizzle Kit does not model PostgreSQL EXCLUDE constraints.
// See drizzle/0001_custom_constraints.sql.

export type Booking = typeof bookings.$inferSelect;
export type NewBooking = typeof bookings.$inferInsert;

export const bookingStatusesOccupyingSlot = [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
] as const;

export type OccupyingBookingStatus = (typeof bookingStatusesOccupyingSlot)[number];
