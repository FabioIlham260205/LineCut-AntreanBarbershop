export const NOTIFICATION_TYPE_LABELS = {
  TEN_MINUTES: "10 menit sebelum giliran",
  CALLED: "Giliran dipanggil",
  BOOKING_CONFIRMED: "Booking dikonfirmasi",
  BOOKING_REMINDER: "Pengingat booking",
  CANCELLED: "Dibatalkan",
  NO_SHOW: "Tidak hadir",
  INFO: "Informasi",
} as const;

export type NotificationType = keyof typeof NOTIFICATION_TYPE_LABELS;

export type NotificationChannel = "IN_APP" | "WEB_PUSH" | "WHATSAPP";

export const NOTIFICATION_CHANNEL_LABELS: Record<NotificationChannel, string> = {
  IN_APP: "In-app",
  WEB_PUSH: "Web push",
  WHATSAPP: "WhatsApp",
};

export type NotificationStatus = "TERJADWAL" | "TERKIRIM" | "GAGAL";

export const NOTIFICATION_STATUS_LABELS: Record<NotificationStatus, string> = {
  TERJADWAL: "Terjadwal",
  TERKIRIM: "Terkirim",
  GAGAL: "Gagal",
};

export interface AppNotification {
  id: string;
  customerId: string;
  queueId: string | null;
  bookingId: string | null;
  type: NotificationType;
  title: string;
  message: string;
  channel: NotificationChannel;
  status: NotificationStatus;
  scheduledAt: string | null;
  sentAt: string | null;
  readAt: string | null;
  retryCount: number;
  createdAt: string;
}

export interface AdminNotificationRow {
  notification: AppNotification & {
    queueCode?: string | null;
  };
  customerName: string;
  queueCode: string | null;
}
