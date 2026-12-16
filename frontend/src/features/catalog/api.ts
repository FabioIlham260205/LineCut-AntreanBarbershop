import type { BarberDto, ServiceDto } from "@linecut/shared";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";

export async function getServices(): Promise<ServiceDto[]> {
  const { data } = await api.get<ServiceDto[]>(endpoints.services);
  return data;
}

export async function getBarbers(): Promise<BarberDto[]> {
  const { data } = await api.get<BarberDto[]>(endpoints.barbers);
  return data;
}
