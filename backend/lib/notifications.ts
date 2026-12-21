import { eq } from "drizzle-orm";
import { after } from "next/server";

import { db, type DbClient } from "@/db";
import { notifications, pushSubscriptions } from "@/db/schema";
import { getSetting, type NotificationChannel } from "@/lib/settings";
import { buildPushPayload, sendWebPush } from "@/lib/web-push";

export type NotificationType =
  | "TEN_MINUTES"
  | "CALLED"
  | "BOOKING_CONFIRMED"
  | "BOOKING_REMINDER"
  | "CANCELLED"
  | "NO_SHOW"
  | "INFO";

export type { NotificationChannel };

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

const TOGGLE_BY_TYPE: Partial<
  Record<NotificationType, "tenMinutes" | "called" | "bookingConfirmed" | "bookingReminderH2">
> = {
  TEN_MINUTES: "tenMinutes",
  CALLED: "called",
  BOOKING_CONFIRMED: "bookingConfirmed",
  BOOKING_REMINDER: "bookingReminderH2",
};

export type PushDeliverySummary = {
  sent: number;
  failed: number;
  removed: number;
};

export async function sendPushToCustomer(
  customerId: string,
  notification: { id: string; title: string; message: string },
): Promise<PushDeliverySummary> {
  const subscriptions = await db
    .select()
    .from(pushSubscriptions)
    .where(eq(pushSubscriptions.customerId, customerId));

  const summary: PushDeliverySummary = { sent: 0, failed: 0, removed: 0 };
  if (subscriptions.length === 0) return summary;

  const payload = buildPushPayload(notification);

  for (const subscription of subscriptions) {
    const result = await sendWebPush(
      {
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      },
      payload,
    );

    if (result.ok) {
      summary.sent += 1;
      continue;
    }

    if (result.expired) {
      await db
        .delete(pushSubscriptions)
        .where(eq(pushSubscriptions.id, subscription.id));
      summary.removed += 1;
      continue;
    }

    summary.failed += 1;
    console.error("[push] gagal mengirim notifikasi", result.reason);
  }

  return summary;
}

export async function deliverPendingPushNotification(
  notificationId: string,
): Promise<void> {
  const [notification] = await db
    .select()
    .from(notifications)
    .where(eq(notifications.id, notificationId))
    .limit(1);

  if (!notification || notification.status !== "TERJADWAL") return;

  const summary = await sendPushToCustomer(notification.customerId, notification);
  const status = summary.sent > 0 ? "TERKIRIM" : "GAGAL";

  await db
    .update(notifications)
    .set({
      status,
      sentAt: status === "TERKIRIM" ? new Date() : null,
    })
    .where(eq(notifications.id, notificationId));
}

export async function createNotification(
  client: DbClient,
  input: CreateNotificationInput,
): Promise<void> {
  const settings = await getSetting("notification_settings");
  const toggle = TOGGLE_BY_TYPE[input.type];
  if (toggle && !settings[toggle]) return;

  const requestedChannels = input.channels ?? settings.channels;
  const channels = Array.from(new Set(requestedChannels)).filter(
    (channel): channel is NotificationChannel =>
      channel === "IN_APP" || channel === "WEB_PUSH",
  );

  if (channels.includes("WEB_PUSH")) {
    const [subscription] = await client
      .select({ id: pushSubscriptions.id })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.customerId, input.customerId))
      .limit(1);

    if (!subscription) {
      const index = channels.indexOf("WEB_PUSH");
      if (index >= 0) channels.splice(index, 1);
    }
  }

  if (channels.length === 0) return;

  const now = new Date();
  const inserted = await client
    .insert(notifications)
    .values(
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
        scheduledAt: input.scheduledAt ?? (channel === "IN_APP" ? null : now),
        sentAt: channel === "IN_APP" ? now : null,
      })),
    )
    .returning({ id: notifications.id, channel: notifications.channel });

  const pushRow = inserted.find((row) => row.channel === "WEB_PUSH");
  if (pushRow) {
    after(async () => {
      try {
        await deliverPendingPushNotification(pushRow.id);
      } catch (error) {
        console.error("[push] gagal memproses notifikasi", error);
      }
    });
  }
}
