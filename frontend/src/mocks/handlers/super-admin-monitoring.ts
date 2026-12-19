import { delay, http } from "msw";
import { currentMockProfile } from "@/mocks/admin-data";
import { listMockAuditLogs } from "@/mocks/audit-data";
import {
  fail,
  MOCK_DELAY,
  okPage,
  pageMeta,
  paginate,
  readPageParams,
} from "./shared";

export const superAdminMonitoringHandlers = [
  http.get("/api/super-admin/monitoring", async ({ request }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    if (profile.role !== "SUPER_ADMIN") {
      return fail(403, "FORBIDDEN", "Kamu tidak punya akses ke halaman ini.");
    }

    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const rows = listMockAuditLogs({
      category: url.searchParams.get("category") ?? undefined,
      actor: url.searchParams.get("actor") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    });

    return okPage(
      paginate(rows, page, pageSize),
      pageMeta(page, pageSize, rows.length),
    );
  }),
];
