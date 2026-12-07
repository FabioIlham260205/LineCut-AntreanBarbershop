import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import { listAdminNotifications, resendNotification } from "../api";
import type { AdminNotificationQuery } from "../api";

const ADMIN_KEY = ["admin", "notifications"] as const;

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
      pushToast(
        `Notifikasi "${notification.title}" dikirim ulang.`,
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
