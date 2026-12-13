import { mockAdminBookings } from "@/mocks/admin-booking-data";
import { listMockAdminQueues } from "@/mocks/admin-queue-data";
import { mockBarbers, mockCustomersAuth, mockProfiles } from "@/mocks/admin-data";
import { mockAuditLogs } from "@/mocks/audit-data";
import type { SuperAdminDashboard } from "@/types/super-admin-dashboard";

export function getMockSuperAdminDashboard(): SuperAdminDashboard {
  return {
    totals: {
      admins: mockProfiles.filter(
        (profile) => profile.role === "ADMIN" && profile.isActive,
      ).length,
      barbers: mockBarbers.length,
      customers: mockCustomersAuth.length,
      bookings: mockAdminBookings.length,
      queues: listMockAdminQueues({}).length,
    },
    activity: mockAuditLogs.slice(0, 10),
  };
}
