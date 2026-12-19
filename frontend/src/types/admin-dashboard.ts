import type { AdminQueueRecord } from "@/types/admin-queue";
import type { AuditLogRow } from "@/types/audit";

/**
 * Contract for `GET /api/admin/dashboard`.
 * Mirrors `getAdminDashboard()` in `backend/services/admin.service.ts`.
 */
export interface AdminDashboardTotals {
  bookings: number;
  queues: number;
  walkIns: number;
  bookingQueues: number;
  waiting: number;
  inService: number;
  completed: number;
  noShow: number;
}

export interface AdminDashboardHourly {
  /** Hour label in `HH:00` format (Asia/Jakarta). */
  hour: string;
  bookings: number;
  walkIns: number;
}

export type BarberAvailability = "TERSEDIA" | "DILAYANI";

export interface AdminDashboardBarber {
  id: string;
  name: string;
  chairNumber: number | null;
  specialty: string | null;
  status: BarberAvailability;
  currentQueueCode: string | null;
  currentService: string | null;
  startedAt: string | null;
}

export interface AdminDashboardQueue {
  queue: AdminQueueRecord;
  customerName: string;
  barberName: string | null;
}

export interface AdminDashboard {
  date: string;
  totals: AdminDashboardTotals;
  hourly: AdminDashboardHourly[];
  barberStatus: AdminDashboardBarber[];
  nextQueues: AdminDashboardQueue[];
  activity: AuditLogRow[];
}
