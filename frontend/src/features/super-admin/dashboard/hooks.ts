import { useQuery } from "@tanstack/react-query";
import { getSuperAdminDashboard } from "./api";

const KEY = ["super-admin", "dashboard"] as const;

export function useSuperAdminDashboard() {
  return useQuery({
    queryKey: KEY,
    queryFn: getSuperAdminDashboard,
    refetchInterval: 30_000,
  });
}
