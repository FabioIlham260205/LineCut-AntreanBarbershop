import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listAdminNotifications } from "../api";
import type { AdminNotificationQuery } from "../api";

const ADMIN_KEY = ["admin", "notifications"] as const;

export function useAdminNotifications(query: AdminNotificationQuery) {
  return useQuery({
    queryKey: [...ADMIN_KEY, query],
    queryFn: () => listAdminNotifications(query),
    placeholderData: keepPreviousData,
  });
}
