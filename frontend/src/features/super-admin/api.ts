import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type {
  AdminAccountInput,
  SuperAdminDetail,
  SuperAdminRow,
} from "@/types/admin";
import type { SettingsMap } from "@/types/settings";

export async function listSuperAdmins(): Promise<SuperAdminRow[]> {
  const response = await api.get<SuperAdminRow[]>(endpoints.superAdmin.admins);
  return response.data;
}

export async function getSuperAdmin(id: string): Promise<SuperAdminDetail> {
  const response = await api.get<SuperAdminDetail>(
    endpoints.superAdmin.admin(id),
  );
  return response.data;
}

export async function createSuperAdmin(
  input: AdminAccountInput,
): Promise<SuperAdminDetail> {
  const response = await api.post<SuperAdminDetail>(
    endpoints.superAdmin.admins,
    input,
  );
  return response.data;
}

export async function updateSuperAdmin(
  id: string,
  input: Partial<AdminAccountInput>,
): Promise<SuperAdminDetail> {
  const response = await api.patch<SuperAdminDetail>(
    endpoints.superAdmin.admin(id),
    input,
  );
  return response.data;
}

export async function setSuperAdminStatus(
  id: string,
  isActive: boolean,
): Promise<SuperAdminDetail> {
  const response = await api.patch<SuperAdminDetail>(
    endpoints.superAdmin.adminStatus(id),
    { isActive },
  );
  return response.data;
}

export async function getSettings(): Promise<SettingsMap> {
  const response = await api.get<SettingsMap>(endpoints.superAdmin.settings);
  return response.data;
}

export async function saveSettings(settings: SettingsMap): Promise<SettingsMap> {
  const response = await api.put<SettingsMap>(endpoints.superAdmin.settings, {
    settings,
  });
  return response.data;
}
