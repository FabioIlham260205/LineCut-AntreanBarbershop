export interface ReportPeriod {
  from: string;
  to: string;
}

/**
 * Contract for `GET /api/admin/reports`.
 * Mirrors `getAdminReports()` in `backend/services/admin.service.ts`.
 */
export interface ReportTotals {
  bookings: number;
  walkIns: number;
  completed: number;
  cancellations: number;
  noShow: number;
  queues: number;
}

export interface ReportBarber {
  barberId: string;
  name: string;
  chairNumber: number | null;
  bookingCount: number;
  walkInCount: number;
  completedCount: number;
  avgDurationMinutes: number;
}

export interface AdminReport {
  period: ReportPeriod;
  totals: ReportTotals;
  perBarber: ReportBarber[];
}
