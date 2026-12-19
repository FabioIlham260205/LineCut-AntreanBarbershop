import { mockBarbers } from "@/mocks/admin-data";
import type { AdminReport } from "@/types/report";

function daysBetween(from: string, to: string): number {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return 1;
  return Math.floor((end - start) / 86_400_000) + 1;
}

/**
 * Deterministic demo aggregation. Real values come from the backend; the mock
 * only needs to be plausible and stable for a given period.
 */
export function getMockAdminReport(from: string, to: string): AdminReport {
  const factor = Math.max(1, Math.round(daysBetween(from, to) / 7));

  const perBarber = mockBarbers.map((barber, index) => {
    const chair = barber.chairNumber ?? index + 1;
    const bookingCount = (chair * 6 + 4) * factor;
    const walkInCount = (chair * 4 + 1) * factor;

    return {
      barberId: barber.id,
      name: barber.name,
      chairNumber: barber.chairNumber,
      bookingCount,
      walkInCount,
      completedCount: Math.max(0, bookingCount + walkInCount - chair),
      avgDurationMinutes: 38 + chair * 3,
    };
  });

  const bookings = perBarber.reduce((total, row) => total + row.bookingCount, 0);
  const walkIns = perBarber.reduce((total, row) => total + row.walkInCount, 0);

  return {
    period: { from, to },
    totals: {
      bookings,
      walkIns,
      completed: perBarber.reduce((total, row) => total + row.completedCount, 0),
      cancellations: Math.round(walkIns * 0.06),
      noShow: Math.round(bookings * 0.04),
      queues: bookings + walkIns,
    },
    perBarber,
  };
}

export function exportMockReportsCsv(from: string, to: string): string {
  const report = getMockAdminReport(from, to);
  const lines = [
    "Barber,Booking,Walk-in,Selesai,Rata-rata Durasi (menit)",
    ...report.perBarber.map((row) =>
      [
        JSON.stringify(row.name),
        row.bookingCount,
        row.walkInCount,
        row.completedCount,
        row.avgDurationMinutes,
      ].join(","),
    ),
  ];

  return lines.join("\n");
}
