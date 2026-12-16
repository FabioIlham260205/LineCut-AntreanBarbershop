import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AdminDashboard } from "@/types/admin-dashboard";

export async function getAdminDashboard(date?: string): Promise<AdminDashboard> {
  const response = await api.get<AdminDashboard>(endpoints.admin.dashboard, {
    params: date ? { date } : undefined,
  });

  return response.data;
}
