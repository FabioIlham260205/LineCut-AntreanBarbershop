import { api, getPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  AdminNotificationRow,
  AppNotification,
  NotificationStatus,
} from "@/types/notification";
import type { PaginatedList } from "@/types/pagination";

export interface AdminNotificationQuery {
  page: number;
  pageSize: number;
  status?: NotificationStatus;
  search?: string;
}

/** Builds a query string while skipping empty filters. */
export function toQuery(
  params: Record<string, string | number | undefined>,
): string {
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

export function listAdminNotifications(
  query: AdminNotificationQuery,
): Promise<PaginatedList<AdminNotificationRow>> {
  return getPaginated<AdminNotificationRow>(
    `${endpoints.admin.notifications}${toQuery({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      search: query.search,
    })}`,
  );
}

export async function resendNotification(id: string): Promise<AppNotification> {
  const response = await api.post<AppNotification>(
    endpoints.admin.resendNotification(id),
  );
  return response.data;
}

export interface CustomerNotificationQuery {
  page: number;
  pageSize: number;
  unreadOnly?: boolean;
}

export function listCustomerNotifications(
  query: CustomerNotificationQuery,
): Promise<PaginatedList<AppNotification>> {
  return getPaginated<AppNotification>(
    `${endpoints.customer.notifications}${toQuery({
      page: query.page,
      pageSize: query.pageSize,
      unread: query.unreadOnly ? "true" : undefined,
    })}`,
  );
}

export async function markNotificationRead(id: string): Promise<AppNotification> {
  const response = await api.patch<AppNotification>(
    endpoints.customer.readNotification(id),
  );
  return response.data;
}
