import { api, getPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AdminCustomerDetail, AdminCustomerRow } from "@/types/admin";
import type { PaginatedList } from "@/types/pagination";

export interface AdminCustomerQuery {
  page: number;
  pageSize: number;
  search?: string;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function listAdminCustomers(query: AdminCustomerQuery): Promise<PaginatedList<AdminCustomerRow>> {
  return getPaginated<AdminCustomerRow>(
    `${endpoints.admin.customers}${toQuery({ page: query.page, pageSize: query.pageSize, search: query.search })}`,
  );
}

export async function getAdminCustomer(id: string): Promise<AdminCustomerDetail> {
  const response = await api.get<AdminCustomerDetail>(endpoints.admin.customer(id));
  return response.data;
}
