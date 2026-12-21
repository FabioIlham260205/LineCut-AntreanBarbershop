import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import {
  listAdminNotifications,
  listCustomerNotifications,
  markNotificationRead,
  resendNotification,
} from "../api";
import type { AdminNotificationQuery, CustomerNotificationQuery } from "../api";

const ADMIN_KEY = ["admin", "notifications"] as const;
const CUSTOMER_KEY = ["customer", "notifications"] as const;

export function useAdminNotifications(query: AdminNotificationQuery) {
  return useQuery({
    queryKey: [...ADMIN_KEY, query],
    queryFn: () => listAdminNotifications(query),
    placeholderData: keepPreviousData,
  });
}

export function useResendNotification() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (id: string) => resendNotification(id),
    onSuccess: (notification) => {
      void queryClient.invalidateQueries({ queryKey: ADMIN_KEY });
      if (notification.status === "GAGAL") {
        pushToast("Notifikasi gagal dikirim ulang. Periksa kanal atau langganan push.", "error");
      } else {
        pushToast(`Notifikasi "${notification.title}" dikirim ulang.`, "success");
      }
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useCustomerNotifications(
  query: CustomerNotificationQuery,
  enabled = true,
) {
  return useQuery({
    queryKey: [...CUSTOMER_KEY, query],
    queryFn: () => listCustomerNotifications(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CUSTOMER_KEY });
      pushToast("Notifikasi ditandai sudah dibaca.", "success");
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
