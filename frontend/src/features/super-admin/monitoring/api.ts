import { getPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AuditLogRow } from "@/types/audit";
import type { MonitoringQuery } from "@/types/monitoring";
import type { PaginatedList } from "@/types/pagination";

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function listMonitoring(
  query: MonitoringQuery,
): Promise<PaginatedList<AuditLogRow>> {
  return getPaginated<AuditLogRow>(
    `${endpoints.superAdmin.monitoring}${toQuery({
      page: query.page,
      pageSize: query.pageSize,
      category: query.category,
      actor: query.actor,
      search: query.search,
      from: query.from,
      to: query.to,
    })}`,
  );
}
