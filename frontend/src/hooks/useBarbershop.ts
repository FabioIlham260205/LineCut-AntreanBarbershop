import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { BarbershopPublic } from "@/types/settings";

export function useBarbershop() {
  return useQuery({
    queryKey: ["public", "barbershop"],
    queryFn: async () => {
      const response = await api.get<BarbershopPublic>(endpoints.barbershop);
      return response.data;
    },
    staleTime: 10 * 60_000,
  });
}

export function formatOperatingHours(value?: BarbershopPublic | null): string {
  if (!value) return "10:00 – 21:00 WIB";

  const today = new Date().getDay();
  const range = today === 0 || today === 6 ? value.operatingHours.satSun : value.operatingHours.monFri;

  return `${range.open} – ${range.close} WIB`;
}
