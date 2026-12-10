import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { CustomerSummary } from "@/types/auth";

export interface ActiveQueue {
  id: string;
  queueCode: string;
  trackingCode: string | null;
  status: string;
  serviceName: string;
  position: number;
  total: number;
  estimatedWaitMinutes: number;
}

export interface ActiveBooking {
  bookingCode: string;
  startAt: string;
  status: string;
  serviceName: string;
  barber?: { name: string } | null;
}

export interface HistoryItem {
  kind: "BOOKING" | "QUEUE";
  id?: string;
  code: string;
  date: string;
  serviceName: string;
  barberName: string | null;
  type: string;
  status: string;
  price: number | null;
}

export interface CustomerDashboardData {
  activeQueue: ActiveQueue | null;
  activeBooking: ActiveBooking | null;
  recent: HistoryItem[];
  unreadNotificationCount: number;
}

export async function getCustomerDashboard(): Promise<CustomerDashboardData> {
  const res = await api.get<CustomerDashboardData>(endpoints.customer.dashboard);
  return res.data;
}

export async function getCustomerProfile(): Promise<CustomerSummary> {
  const res = await api.get<CustomerSummary>(endpoints.customer.profile);
  return res.data;
}

export async function updateCustomerProfile(input: { name?: string; email?: string; hairNotes?: string | null }): Promise<CustomerSummary> {
  const res = await api.patch<CustomerSummary>(endpoints.customer.profile, input);
  return res.data;
}

export async function getCustomerHistory(params?: { from?: string; to?: string; status?: string; type?: string }): Promise<HistoryItem[]> {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params ?? {})) {
    if (v) search.set(k, v);
  }
  const q = search.toString();
  const res = await api.get<HistoryItem[]>(`${endpoints.customer.history}${q ? `?${q}` : ""}`);
  return res.data;
}
