import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import type {
  AdminQueueAction,
  AdminQueueActionInput,
} from "@/types/admin-queue";
import { actionAdminQueue, getAdminQueue, listAdminQueues } from "./adminApi";
import type { AdminQueueQuery } from "./adminApi";

const KEY = ["admin", "queues"] as const;

export function useAdminQueues(query: AdminQueueQuery) {
  return useQuery({
    queryKey: [...KEY, "list", query],
    queryFn: () => listAdminQueues(query),
    placeholderData: keepPreviousData,
  });
}

export function useAdminQueue(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => getAdminQueue(id!),
    enabled: Boolean(id),
  });
}

const ACTION_MESSAGE: Record<AdminQueueAction, string> = {
  call: "Antrean berhasil dipanggil.",
  start: "Antrean mulai dilayani.",
  finish: "Antrean ditandai selesai.",
  "no-show": "Antrean ditandai tidak hadir.",
  cancel: "Antrean dibatalkan.",
  notify: "Notifikasi 10 menit dikirim.",
};

export interface AdminQueueActionVariables {
  id: string;
  action: AdminQueueAction;
  input?: AdminQueueActionInput;
}

export function useAdminQueueAction() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, action, input }: AdminQueueActionVariables) =>
      actionAdminQueue(id, action, input),
    onSuccess: (_result, variables) => {
      void queryClient.invalidateQueries({ queryKey: KEY });
      pushToast(ACTION_MESSAGE[variables.action], "success");
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
