import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getAdminCustomer, listAdminCustomers } from "../api";
import type { AdminCustomerQuery } from "../api";

const KEY = ["admin", "customers"] as const;

export function useAdminCustomers(query: AdminCustomerQuery) {
  return useQuery({
    queryKey: [...KEY, "list", query],
    queryFn: () => listAdminCustomers(query),
    placeholderData: keepPreviousData,
  });
}

export function useAdminCustomer(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", id],
    queryFn: () => getAdminCustomer(id!),
    enabled: Boolean(id),
  });
}
