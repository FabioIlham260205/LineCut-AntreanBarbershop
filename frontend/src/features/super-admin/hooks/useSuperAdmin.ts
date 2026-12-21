import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import type { AdminAccountInput } from "@/types/admin";
import type { SettingsMap } from "@/types/settings";
import {
  createSuperAdmin,
  getSettings,
  getSuperAdmin,
  listSuperAdmins,
  saveSettings,
  setSuperAdminStatus,
  updateSuperAdmin,
} from "../api";

const ADMINS_KEY = ["super-admin", "admins"] as const;
const SETTINGS_KEY = ["super-admin", "settings"] as const;
const PUBLIC_BARBERSHOP_KEY = ["public", "barbershop"] as const;

export function useSuperAdmins() {
  return useQuery({
    queryKey: ADMINS_KEY,
    queryFn: listSuperAdmins,
  });
}

export function useSuperAdminDetail(id: string) {
  return useQuery({
    queryKey: [...ADMINS_KEY, id],
    queryFn: () => getSuperAdmin(id),
    enabled: Boolean(id),
  });
}

export function useSaveSuperAdmin() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: AdminAccountInput }) =>
      id ? updateSuperAdmin(id, values) : createSuperAdmin(values),
    onSuccess: (admin, variables) => {
      void queryClient.invalidateQueries({ queryKey: ADMINS_KEY });
      pushToast(
        variables.id
          ? `Data ${admin.fullName} berhasil diperbarui.`
          : `Admin ${admin.fullName} berhasil ditambahkan.`,
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useToggleSuperAdminStatus() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      setSuperAdminStatus(id, isActive),
    onSuccess: (admin) => {
      void queryClient.invalidateQueries({ queryKey: ADMINS_KEY });
      pushToast(
        admin.isActive
          ? `${admin.fullName} diaktifkan kembali.`
          : `${admin.fullName} dinonaktifkan.`,
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useSettings() {
  return useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: getSettings,
  });
}

export function useSaveSettings() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: (settings: SettingsMap) => saveSettings(settings),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: SETTINGS_KEY });
      void queryClient.invalidateQueries({ queryKey: PUBLIC_BARBERSHOP_KEY });
      pushToast("Pengaturan barbershop berhasil disimpan.", "success");
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
