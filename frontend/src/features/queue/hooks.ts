import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createWalkIn, getQueueSummary } from "./api";
import type { CreateWalkInInput } from "./api";

export function useQueueSummary() {
  return useQuery({
    queryKey: ["queue", "live"],
    queryFn: getQueueSummary,
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  });
}

export function useCreateWalkIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateWalkInInput) => createWalkIn(input),
    onSuccess: () => {
      // A new number changes the live counters shown on the queue pages.
      void queryClient.invalidateQueries({ queryKey: ["queue", "live"] });
    },
  });
}
