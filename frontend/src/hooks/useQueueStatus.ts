import { useQuery } from "@tanstack/react-query";
import { env } from "@/config/env";
import { getQueueStatus } from "@/features/queue/api";
import { isActiveBookingStatus } from "@/types/booking";

export function useQueueStatus(code: string | null) {
  return useQuery({
    queryKey: ["queue", code],
    queryFn: () => getQueueStatus(code ?? ""),
    enabled: Boolean(code),
    retry: 1,
    refetchInterval: (query) => {
      // Jangan polling saat kode tidak ditemukan atau request gagal.
      if (query.state.status === "error") return false;

      const status = query.state.data?.status;
      if (!status) return false;

      return isActiveBookingStatus(status) ? env.queuePollInterval : false;
    },
    refetchOnWindowFocus: true,
  });
}
