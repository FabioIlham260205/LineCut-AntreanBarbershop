import { api, getPaginated } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { Booking, BookingStatus } from "@/types/booking";
import type { PaginatedList } from "@/types/pagination";

export interface AdminBookingQuery {
  page: number;
  pageSize: number;
  status?: BookingStatus;
  search?: string;
  from?: string;
  to?: string;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export function listAdminBookings(query: AdminBookingQuery): Promise<PaginatedList<Booking>> {
  return getPaginated<Booking>(
    `${endpoints.admin.bookings}${toQuery({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status,
      search: query.search,
      from: query.from,
      to: query.to,
    })}`,
  );
}

export async function getAdminBooking(code: string): Promise<Booking> {
  const response = await api.get<Booking>(endpoints.admin.booking(code));
  return response.data;
}

export type BookingAction = "check-in" | "cancel" | "no-show";

export async function actionAdminBooking(code: string, action: BookingAction): Promise<Booking> {
  const response = await api.post<Booking>(endpoints.admin.bookingAction(code, action));
  return response.data;
}
