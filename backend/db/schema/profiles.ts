import type { AnyPgColumn } from "drizzle-orm/pg-core";
import {
  boolean,
  date,
  index,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { roleType } from "./enums";

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fullName: varchar("full_name", { length: 100 }).notNull(),
    email: varchar("email", { length: 150 }).notNull().unique(),
    // Nullable for operational staff who do not log in to the admin console.
    passwordHash: text("password_hash"),
    role: roleType("role").notNull().default("STAFF"),
    shift: varchar("shift", { length: 50 }),
    isActive: boolean("is_active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    leaveStart: date("leave_start"),
    leaveEnd: date("leave_end"),
    createdBy: uuid("created_by").references((): AnyPgColumn => profiles.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("profiles_role_idx").on(table.role),
    index("profiles_active_idx").on(table.isActive),
  ],
);

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
