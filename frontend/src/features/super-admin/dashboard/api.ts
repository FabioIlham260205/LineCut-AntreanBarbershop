import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { SuperAdminDashboard } from "@/types/super-admin-dashboard";

export async function getSuperAdminDashboard(): Promise<SuperAdminDashboard> {
  const response = await api.get<SuperAdminDashboard>(endpoints.superAdmin.dashboard);
  return response.data;
}
