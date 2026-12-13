import type { AuditLogRow } from "@/types/audit";

/**
 * Contract for `GET /api/super-admin/dashboard`.
 * Mirrors `getSuperAdminDashboard()` in `backend/services/super-admin.service.ts`.
 */
export interface SuperAdminDashboardTotals {
  admins: number;
  barbers: number;
  customers: number;
  bookings: number;
  queues: number;
}

export interface SuperAdminDashboard {
  totals: SuperAdminDashboardTotals;
  activity: AuditLogRow[];
}
