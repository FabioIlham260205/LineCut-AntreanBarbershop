import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export type BarberScheduleEntry = {
  /** 0 = Sunday, 6 = Saturday (Asia/Jakarta). */
  day: number;
  /** HH:mm in Asia/Jakarta. */
  start: string;
  /** HH:mm in Asia/Jakarta. */
  end: string;
};

export const barbers = pgTable(
  "barbers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    specialty: varchar("specialty", { length: 150 }),
    photoUrl: text("photo_url"),
    chairNumber: integer("chair_number"),
    rating: doublePrecision("rating").notNull().default(0),
    schedule: jsonb("schedule").$type<BarberScheduleEntry[]>().notNull().default([]),
    leaveStart: date("leave_start"),
    leaveEnd: date("leave_end"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("barbers_active_idx").on(table.isActive),
    uniqueIndex("barbers_chair_number_unique")
      .on(table.chairNumber)
      .where(sql`${table.chairNumber} IS NOT NULL AND ${table.isActive} = true`),
    check("barbers_rating_check", sql`${table.rating} >= 0 AND ${table.rating} <= 5`),
    check(
      "barbers_chair_number_check",
      sql`${table.chairNumber} IS NULL OR ${table.chairNumber} > 0`,
    ),
  ],
);

export type Barber = typeof barbers.$inferSelect;
export type NewBarber = typeof barbers.$inferInsert;
