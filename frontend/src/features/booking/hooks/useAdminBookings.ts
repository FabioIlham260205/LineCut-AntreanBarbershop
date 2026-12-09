import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import type { BookingAction, AdminBookingQuery } from "../adminApi";
import { actionAdminBooking, getAdminBooking, listAdminBookings } from "../adminApi";

const KEY = ["admin", "bookings"] as const;

export function useAdminBookings(query: AdminBookingQuery) {
  return useQuery({
    queryKey: [...KEY, "list", query],
    queryFn: () => listAdminBookings(query),
    placeholderData: keepPreviousData,
  });
}

export function useAdminBooking(code: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", code],
    queryFn: () => getAdminBooking(code!),
    enabled: Boolean(code),
  });
}

const ACTION_LABEL: Record<BookingAction, string> = {
  "check-in": "Booking ditandai check-in.",
  cancel: "Booking dibatalkan.",
  "no-show": "Booking ditandai no-show.",
};

export function useAdminBookingAction(code: string | undefined) {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (action: BookingAction) => actionAdminBooking(code!, action),
    onSuccess: (_data, action) => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      pushToast(ACTION_LABEL[action], "success");
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
