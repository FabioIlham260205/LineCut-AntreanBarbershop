import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { AdminBarber, BarberInput, StaffInput, StaffMember } from "@/types/admin";

export async function listBarbers(): Promise<AdminBarber[]> {
  const response = await api.get<AdminBarber[]>(endpoints.admin.barbers);
  return response.data;
}

export async function createBarber(input: BarberInput): Promise<AdminBarber> {
  const response = await api.post<AdminBarber>(endpoints.admin.barbers, input);
  return response.data;
}

export async function updateBarber(
  id: string,
  input: Partial<BarberInput>,
): Promise<AdminBarber> {
  const response = await api.patch<AdminBarber>(endpoints.admin.barber(id), input);
  return response.data;
}

export async function listStaff(): Promise<StaffMember[]> {
  const response = await api.get<StaffMember[]>(endpoints.admin.staff);
  return response.data;
}

export async function createStaff(input: StaffInput): Promise<StaffMember> {
  const response = await api.post<StaffMember>(endpoints.admin.staff, input);
  return response.data;
}

export async function updateStaff(
  id: string,
  input: Partial<StaffInput>,
): Promise<StaffMember> {
  const response = await api.patch<StaffMember>(endpoints.admin.staffMember(id), input);
  return response.data;
}
