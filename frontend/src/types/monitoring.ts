export const AUDIT_CATEGORIES = [
  "ADMIN",
  "BARBER",
  "BOOKING",
  "NOTIFICATION",
  "QUEUE",
  "SETTINGS",
  "STAFF",
] as const;

export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory, string> = {
  ADMIN: "Admin",
  BARBER: "Barber",
  BOOKING: "Booking",
  NOTIFICATION: "Notifikasi",
  QUEUE: "Antrean",
  SETTINGS: "Pengaturan",
  STAFF: "Staff",
};

export interface MonitoringQuery {
  page: number;
  pageSize: number;
  category?: string;
  actor?: string;
  search?: string;
  from?: string;
  to?: string;
}
