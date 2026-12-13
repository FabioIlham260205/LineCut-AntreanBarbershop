import { useQuery } from "@tanstack/react-query";
import { getBarbers, getServices } from "./api";

const CATALOG_STALE_TIME = 5 * 60_000;

export function useServices() {
  return useQuery({
    queryKey: ["catalog", "services"],
    queryFn: getServices,
    staleTime: CATALOG_STALE_TIME,
    retry: 1,
  });
}

export function useBarbers() {
  return useQuery({
    queryKey: ["catalog", "barbers"],
    queryFn: getBarbers,
    staleTime: CATALOG_STALE_TIME,
    retry: 1,
  });
}
