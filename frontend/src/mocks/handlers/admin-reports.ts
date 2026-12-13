import { HttpResponse, delay, http } from "msw";
import { currentMockProfile } from "@/mocks/admin-data";
import { exportMockReportsCsv, getMockAdminReport } from "@/mocks/report-data";
import { todayInJakarta } from "@/lib/date";
import { fail, MOCK_DELAY, ok } from "./shared";

function readPeriod(url: URL): { from: string; to: string } {
  const today = todayInJakarta();
  return {
    from: url.searchParams.get("from") ?? `${today.slice(0, 7)}-01`,
    to: url.searchParams.get("to") ?? today,
  };
}

export const adminReportHandlers = [
  http.get("/api/admin/reports", async ({ request }) => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) {
      return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    }

    const { from, to } = readPeriod(new URL(request.url));
    return ok(getMockAdminReport(from, to));
  }),

  http.get("/api/admin/reports/export", async ({ request }) => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) {
      return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    }

    const { from, to } = readPeriod(new URL(request.url));
    const csv = exportMockReportsCsv(from, to);

    return new HttpResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="linecut-report-${from}-${to}.csv"`,
      },
    });
  }),
];
