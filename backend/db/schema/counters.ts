import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/** Named counters for human-readable codes, e.g. A-016 or LC-2026-084. */
export const counters = pgTable(
  "counters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    /** QUEUE_DAILY or BOOKING_YEARLY. */
    scope: varchar("scope", { length: 30 }).notNull(),
    /** YYYY-MM-DD for queues, YYYY for bookings. */
    period: varchar("period", { length: 20 }).notNull(),
    lastNumber: integer("last_number").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("counters_scope_period_unique").on(table.scope, table.period),
    check("counters_last_number_check", sql`${table.lastNumber} >= 0`),
  ],
);

export type Counter = typeof counters.$inferSelect;
export type NewCounter = typeof counters.$inferInsert;
