import type { DbClient } from "@/db";
import { notifications } from "@/db/schema";

export type NotificationType =
  | "TEN_MINUTES"
  | "CALLED"
  | "BOOKING_CONFIRMED"
  | "BOOKING_REMINDER"
  | "CANCELLED"
  | "NO_SHOW"
  | "INFO";

export type NotificationChannel = "IN_APP" | "WEB_PUSH" | "WHATSAPP";

export type CreateNotificationInput = {
  customerId: string;
  queueId?: string | null;
  bookingId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
  channels?: NotificationChannel[];
  status?: "TERJADWAL" | "TERKIRIM" | "GAGAL";
  scheduledAt?: Date | null;
};

export async function createNotification(
  client: DbClient,
  input: CreateNotificationInput,
): Promise<void> {
  const channels = input.channels ?? ["IN_APP"];

  await client.insert(notifications).values(
    channels.map((channel) => ({
      customerId: input.customerId,
      queueId: input.queueId ?? null,
      bookingId: input.bookingId ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      channel,
      status:
        input.status ??
        (channel === "IN_APP" ? ("TERKIRIM" as const) : ("TERJADWAL" as const)),
      scheduledAt: input.scheduledAt ?? (channel === "IN_APP" ? null : new Date()),
      sentAt: channel === "IN_APP" ? new Date() : null,
    })),
  );
}
