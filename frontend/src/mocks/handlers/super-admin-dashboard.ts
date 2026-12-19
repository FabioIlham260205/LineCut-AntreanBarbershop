import { delay, http } from "msw";
import { currentMockProfile } from "@/mocks/admin-data";
import { getMockSuperAdminDashboard } from "@/mocks/super-admin-dashboard-data";
import { fail, MOCK_DELAY, ok } from "./shared";

export const superAdminDashboardHandlers = [
  http.get("/api/super-admin/dashboard", async () => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    if (profile.role !== "SUPER_ADMIN") {
      return fail(403, "FORBIDDEN", "Kamu tidak punya akses ke halaman ini.");
    }

    return ok(getMockSuperAdminDashboard());
  }),
];
