import { NextResponse } from "next/server";

import { requireAdmin } from "@/lib/auth";
import { handle } from "@/lib/http";
import { todayJakarta } from "@/lib/time";
import { exportAdminReportsCsv } from "@/services/admin.service";

export async function GET(request: Request) {
  return handle(async () => {
    await requireAdmin(request);
    const url = new URL(request.url);
    const today = todayJakarta();
    const from = url.searchParams.get("from") ?? `${today.slice(0, 7)}-01`;
    const to = url.searchParams.get("to") ?? today;

    const csv = await exportAdminReportsCsv(from, to);

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="linecut-report-${from}-${to}.csv"`,
      },
    });
  });
}
