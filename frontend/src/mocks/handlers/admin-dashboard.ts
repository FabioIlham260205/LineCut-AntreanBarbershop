import { delay, http } from "msw";
import { currentMockProfile } from "@/mocks/admin-data";
import { getMockAdminDashboard } from "@/mocks/dashboard-data";
import { todayInJakarta } from "@/lib/date";
import { fail, MOCK_DELAY, ok } from "./shared";

export const adminDashboardHandlers = [
  http.get("/api/admin/dashboard", async ({ request }) => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) {
      return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    }

    const url = new URL(request.url);
    return ok(
      getMockAdminDashboard(url.searchParams.get("date") ?? todayInJakarta()),
    );
  }),
];
