import { useQuery } from "@tanstack/react-query";
import { env } from "@/config/env";
import { getBooking } from "@/features/booking/api";
import { isActiveBookingStatus } from "@/types/booking";


export function useBooking(code: string | null) {
  return useQuery({
    queryKey: ["booking", code],
    queryFn: () => getBooking(code ?? ""),
    enabled: Boolean(code),
    retry: 1,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (!status) return false;
      return isActiveBookingStatus(status) ? env.queuePollInterval : false;
    },
    refetchOnWindowFocus: true,
  });
}
