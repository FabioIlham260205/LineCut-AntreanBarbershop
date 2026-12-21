import { relations } from "drizzle-orm";

import { auditLogs } from "./audit";
import { barbers } from "./barbers";
import { bookings } from "./bookings";
import { counters } from "./counters";
import { customers } from "./customers";
import { notifications } from "./notifications";
import { passwordResetTokens } from "./password-reset";
import { profiles } from "./profiles";
import { pushSubscriptions } from "./push-subscriptions";
import { queues } from "./queues";
import { services } from "./services";
import { systemSettings } from "./settings";

export const profilesRelations = relations(profiles, ({ one, many }) => ({
  createdByProfile: one(profiles, {
    fields: [profiles.createdBy],
    references: [profiles.id],
    relationName: "profile_creator",
  }),
  createdProfiles: many(profiles, { relationName: "profile_creator" }),
  confirmedBookings: many(bookings, { relationName: "booking_confirmed_by" }),
  cancelledBookings: many(bookings, { relationName: "booking_cancelled_by" }),
  handledQueues: many(queues, { relationName: "queue_handled_by" }),
  updatedSettings: many(systemSettings),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  bookings: many(bookings),
  queues: many(queues),
  notifications: many(notifications),
  passwordResetTokens: many(passwordResetTokens),
  pushSubscriptions: many(pushSubscriptions),
}));

export const barbersRelations = relations(barbers, ({ many }) => ({
  bookings: many(bookings),
  queues: many(queues),
}));

export const servicesRelations = relations(services, ({ many }) => ({
  bookings: many(bookings),
  queues: many(queues),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  customer: one(customers, {
    fields: [bookings.customerId],
    references: [customers.id],
  }),
  barber: one(barbers, {
    fields: [bookings.barberId],
    references: [barbers.id],
  }),
  service: one(services, {
    fields: [bookings.serviceId],
    references: [services.id],
  }),
  confirmedByProfile: one(profiles, {
    fields: [bookings.confirmedBy],
    references: [profiles.id],
    relationName: "booking_confirmed_by",
  }),
  cancelledByProfile: one(profiles, {
    fields: [bookings.cancelledBy],
    references: [profiles.id],
    relationName: "booking_cancelled_by",
  }),
  queue: one(queues, {
    fields: [bookings.id],
    references: [queues.bookingId],
  }),
  notifications: many(notifications),
}));

export const queuesRelations = relations(queues, ({ one, many }) => ({
  booking: one(bookings, {
    fields: [queues.bookingId],
    references: [bookings.id],
  }),
  customer: one(customers, {
    fields: [queues.customerId],
    references: [customers.id],
  }),
  barber: one(barbers, {
    fields: [queues.barberId],
    references: [barbers.id],
  }),
  service: one(services, {
    fields: [queues.serviceId],
    references: [services.id],
  }),
  handledByProfile: one(profiles, {
    fields: [queues.handledBy],
    references: [profiles.id],
    relationName: "queue_handled_by",
  }),
  notifications: many(notifications),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  customer: one(customers, {
    fields: [notifications.customerId],
    references: [customers.id],
  }),
  queue: one(queues, {
    fields: [notifications.queueId],
    references: [queues.id],
  }),
  booking: one(bookings, {
    fields: [notifications.bookingId],
    references: [bookings.id],
  }),
}));

export const systemSettingsRelations = relations(systemSettings, ({ one }) => ({
  updatedByProfile: one(profiles, {
    fields: [systemSettings.updatedBy],
    references: [profiles.id],
  }),
}));

export const passwordResetTokensRelations = relations(
  passwordResetTokens,
  ({ one }) => ({
    customer: one(customers, {
      fields: [passwordResetTokens.customerId],
      references: [customers.id],
    }),
  }),
);

export const pushSubscriptionsRelations = relations(
  pushSubscriptions,
  ({ one }) => ({
    customer: one(customers, {
      fields: [pushSubscriptions.customerId],
      references: [customers.id],
    }),
  }),
);

// Referenced so the schema module keeps every table visible to Drizzle Kit.
export const schemaTables = {
  auditLogs,
  counters,
};
