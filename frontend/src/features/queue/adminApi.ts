import type { QueueStatus } from "@linecut/shared";
import { api, getPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  AdminQueueAction,
  AdminQueueActionInput,
  AdminQueueDetail,
  AdminQueueSummary,
} from "@/types/admin-queue";
import type { PaginatedList } from "@/types/pagination";

export interface AdminQueueQuery {
  page: number;
  pageSize: number;
  /** ISO date (YYYY-MM-DD). Defaults to today on the backend. */
  date?: string;
  status?: QueueStatus;
  barberId?: string;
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

export function listAdminQueues(
  query: AdminQueueQuery,
): Promise<PaginatedList<AdminQueueSummary>> {
  return getPaginated<AdminQueueSummary>(
    `${endpoints.admin.queues}${toQuery({
      page: query.page,
      pageSize: query.pageSize,
      date: query.date,
      status: query.status,
      barberId: query.barberId,
      search: query.search,
    })}`,
  );
}

export async function getAdminQueue(id: string): Promise<AdminQueueDetail> {
  const response = await api.get<AdminQueueDetail>(endpoints.admin.queue(id));
  return response.data;
}

export type AdminQueueActionResult =
  | Omit<AdminQueueDetail, "events">
  | { sent: boolean };

export async function actionAdminQueue(
  id: string,
  action: AdminQueueAction,
  input: AdminQueueActionInput = {},
): Promise<AdminQueueActionResult> {
  const payload =
    action === "call"
      ? input.barberId
        ? { barberId: input.barberId }
        : {}
      : action === "cancel" && input.reason?.trim()
        ? { reason: input.reason.trim() }
        : undefined;

  const response = await api.post<AdminQueueActionResult>(
    endpoints.admin.queueAction(id, action),
    payload,
  );
  return response.data;
}
