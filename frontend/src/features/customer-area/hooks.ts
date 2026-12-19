import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import { getCustomerDashboard, getCustomerHistory, getCustomerProfile, updateCustomerProfile } from "./api";

const KEY = ["customer-area"] as const;

export function useCustomerDashboard() {
  return useQuery({ queryKey: [...KEY, "dashboard"], queryFn: getCustomerDashboard });
}

export function useCustomerProfile() {
  return useQuery({ queryKey: [...KEY, "profile"], queryFn: getCustomerProfile });
}

export function useUpdateCustomerProfile() {
  const qc = useQueryClient();
  const { pushToast } = useToast();
  return useMutation({
    mutationFn: updateCustomerProfile,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["auth"] });
      pushToast("Profil berhasil diperbarui.", "success");
    },
    onError: (error) => pushToast(getErrorMessage(error), "error"),
  });
}

export function useCustomerHistory() {
  return useQuery({ queryKey: [...KEY, "history"], queryFn: () => getCustomerHistory() });
}
