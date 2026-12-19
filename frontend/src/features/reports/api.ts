import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AdminReport } from "@/types/report";

export async function getAdminReports(from: string, to: string): Promise<AdminReport> {
  const response = await api.get<AdminReport>(endpoints.admin.reports, {
    params: { from, to },
  });

  return response.data;
}

export async function downloadReportsCsv(from: string, to: string): Promise<Blob> {
  const response = await api.get<Blob>(endpoints.admin.reportsExport, {
    params: { from, to },
    responseType: "blob",
  });

  return response.data;
}
