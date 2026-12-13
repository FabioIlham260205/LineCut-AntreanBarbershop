import { useQuery } from "@tanstack/react-query";
import { getAdminDashboard } from "./api";

const KEY = ["admin", "dashboard"] as const;

export function useAdminDashboard(date: string) {
  return useQuery({
    queryKey: [...KEY, date],
    queryFn: () => getAdminDashboard(date),
    // Operations staff expect the summary to stay close to real time.
    refetchInterval: 30_000,
  });
}
