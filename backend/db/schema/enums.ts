import { pgEnum } from "drizzle-orm/pg-core";

export const roleType = pgEnum("role_type", ["SUPER_ADMIN", "ADMIN", "STAFF"]);

export const bookingStatus = pgEnum("booking_status", [
  "MENUNGGU_KONFIRMASI",
  "TERKONFIRMASI",
  "CHECK_IN",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
]);

export const queueStatus = pgEnum("queue_status", [
  "MENUNGGU",
  "DIPANGGIL",
  "DILAYANI",
  "SELESAI",
  "DIBATALKAN",
  "NO_SHOW",
]);

export const queueSource = pgEnum("queue_source", ["BOOKING", "WALK_IN"]);

export const notificationType = pgEnum("notif_type", [
  "TEN_MINUTES",
  "CALLED",
  "BOOKING_CONFIRMED",
  "BOOKING_REMINDER",
  "CANCELLED",
  "NO_SHOW",
  "INFO",
]);

export const notificationChannel = pgEnum("notif_channel", [
  "IN_APP",
  "WEB_PUSH",
  "WHATSAPP",
]);

export const notificationStatus = pgEnum("notif_status", [
  "TERJADWAL",
  "TERKIRIM",
  "GAGAL",
]);
