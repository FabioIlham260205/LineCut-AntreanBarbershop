import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 100 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull().unique(),
    email: varchar("email", { length: 150 }).unique(),
    passwordHash: text("password_hash"),
    isRegistered: boolean("is_registered").notNull().default(false),
    hairNotes: text("hair_notes"),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("customers_name_idx").on(table.name),
    check(
      "customers_phone_check",
      sql`${table.phone} ~ '^(\\+62|62|0)8[0-9]{8,12}$'`,
    ),
    check(
      "customers_registered_check",
      sql`(${table.isRegistered} = false) OR (${table.passwordHash} IS NOT NULL)`,
    ),
  ],
);

export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
