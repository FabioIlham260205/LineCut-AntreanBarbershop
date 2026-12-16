import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { bookings } from "./bookings";
import { customers } from "./customers";
import {
  notificationChannel,
  notificationStatus,
  notificationType,
} from "./enums";
import { queues } from "./queues";

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    queueId: uuid("queue_id").references(() => queues.id, {
      onDelete: "set null",
    }),
    bookingId: uuid("booking_id").references(() => bookings.id, {
      onDelete: "set null",
    }),
    type: notificationType("type").notNull(),
    title: varchar("title", { length: 150 }).notNull(),
    message: text("message").notNull(),
    channel: notificationChannel("channel").notNull().default("IN_APP"),
    status: notificationStatus("status").notNull().default("TERJADWAL"),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    readAt: timestamp("read_at", { withTimezone: true }),
    retryCount: integer("retry_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_customer_read_idx").on(table.customerId, table.readAt),
    index("notifications_queue_type_idx").on(table.queueId, table.type),
    index("notifications_status_scheduled_idx").on(
      table.status,
      table.scheduledAt,
    ),
    index("notifications_created_idx").on(table.createdAt),
  ],
);

export type Notification = typeof notifications.$inferSelect;
export type NewNotification = typeof notifications.$inferInsert;
