import { useQuery } from "@tanstack/react-query";
import { env } from "@/config/env";
import type { QueueSummary } from "@/types/queue";

export function useQueueSummary() {
  return useQuery({
    queryKey: ["queue", "today"],
    queryFn: async (): Promise<QueueSummary> => {
      const { getQueueSummary } = await import("@/features/queue/api");
      return getQueueSummary();
    },
    retry: 1,
    refetchInterval: (query) => {
      if (query.state.status === "error") return false;
      if (!query.state.data) return false;

      return env.queuePollInterval;
    },
    refetchOnWindowFocus: true,
  });
}
