import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { MonitoringQuery } from "@/types/monitoring";
import { listMonitoring } from "./api";

const KEY = ["super-admin", "monitoring"] as const;

export function useMonitoring(query: MonitoringQuery, enabled = true) {
  return useQuery({
    queryKey: [...KEY, query],
    queryFn: () => listMonitoring(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}
