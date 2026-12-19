import { describe, expect, it } from "vitest";
import { mockBarbers } from "@/mocks/admin-data";
import { listMockAuditLogs } from "@/mocks/audit-data";
import { getMockSuperAdminDashboard } from "@/mocks/super-admin-dashboard-data";

describe("mock konsol super admin", () => {
  it("dashboard super admin menghitung total dari data mock", () => {
    const dashboard = getMockSuperAdminDashboard();

    expect(dashboard.totals.barbers).toBe(mockBarbers.length);
    expect(dashboard.totals.admins).toBeGreaterThan(0);
    expect(dashboard.totals.customers).toBeGreaterThan(0);
    expect(dashboard.activity).toHaveLength(10);
  });

  it("filter kategori audit hanya mengembalikan kategori terkait", () => {
    const rows = listMockAuditLogs({ category: "SETTINGS" });

    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => row.category === "SETTINGS")).toBe(true);
  });

  it("filter aktor mencocokkan nama secara sebagian", () => {
    const rows = listMockAuditLogs({ actor: "andi" });

    expect(rows.length).toBeGreaterThan(0);
    expect(
      rows.every((row) => (row.actorName ?? "").toLowerCase().includes("andi")),
    ).toBe(true);
  });
});
