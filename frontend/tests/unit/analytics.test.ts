import { describe, expect, it } from "vitest";
import { todayInJakarta } from "@/lib/date";
import { mockBarbers } from "@/mocks/admin-data";
import { listMockAuditLogs, mockAuditLogs } from "@/mocks/audit-data";
import { getMockAdminDashboard } from "@/mocks/dashboard-data";
import {
  exportMockReportsCsv,
  getMockAdminReport,
} from "@/mocks/report-data";

describe("mock dashboard dan laporan", () => {
  it("dashboard admin mengikuti bentuk kontrak API", () => {
    const dashboard = getMockAdminDashboard();

    expect(dashboard.date).toBe(todayInJakarta());
    expect(dashboard.hourly).toHaveLength(12);
    expect(dashboard.hourly[0].hour).toBe("10:00");
    expect(dashboard.totals.queues).toBe(
      dashboard.totals.walkIns + dashboard.totals.bookingQueues,
    );
    expect(dashboard.nextQueues.length).toBeLessThanOrEqual(5);
    expect(dashboard.barberStatus.length).toBeGreaterThan(0);
    expect(dashboard.activity).toHaveLength(8);
  });

  it("laporan menjumlahkan angka per barber", () => {
    const report = getMockAdminReport("2026-12-01", "2026-12-13");
    const bookings = report.perBarber.reduce(
      (total, row) => total + row.bookingCount,
      0,
    );

    expect(report.period).toEqual({ from: "2026-12-01", to: "2026-12-13" });
    expect(report.perBarber).toHaveLength(mockBarbers.length);
    expect(report.totals.bookings).toBe(bookings);
  });

  it("export CSV memakai header yang sama dengan backend", () => {
    const csv = exportMockReportsCsv("2026-12-01", "2026-12-13");

    expect(csv.split("\n")[0]).toBe(
      "Barber,Booking,Walk-in,Selesai,Rata-rata Durasi (menit)",
    );
    expect(csv.split("\n")).toHaveLength(mockBarbers.length + 1);
  });

  it("audit log bisa difilter kategori dan kata kunci", () => {
    const queues = listMockAuditLogs({ category: "QUEUE" });
    expect(queues.length).toBeGreaterThan(0);
    expect(queues.every((row) => row.category === "QUEUE")).toBe(true);

    const term = listMockAuditLogs({ search: "booking" });
    expect(term.length).toBeGreaterThan(0);
    expect(term.length).toBeLessThanOrEqual(mockAuditLogs.length);
  });
});
