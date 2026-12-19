import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import type { BarberInput, StaffInput } from "@/types/admin";
import { createBarber, createStaff, listBarbers, listStaff, updateBarber, updateStaff } from "../api";

const BARBERS_KEY = ["admin", "barbers"] as const;
const STAFF_KEY = ["admin", "staff"] as const;

export function useBarbers() {
  return useQuery({
    queryKey: BARBERS_KEY,
    queryFn: listBarbers,
  });
}

export function useStaffMembers() {
  return useQuery({
    queryKey: STAFF_KEY,
    queryFn: listStaff,
  });
}

interface SaveBarberVariables {
  id?: string;
  values: BarberInput;
}

export function useSaveBarber() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, values }: SaveBarberVariables) =>
      id ? updateBarber(id, values) : createBarber(values),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: BARBERS_KEY });
      pushToast(
        variables.id ? "Data barber berhasil diperbarui." : "Barber baru berhasil ditambahkan.",
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useSaveStaff() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, values }: { id?: string; values: StaffInput }) =>
      id ? updateStaff(id, values) : createStaff(values),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
      pushToast(
        variables.id ? "Data staff berhasil diperbarui." : "Staff baru berhasil ditambahkan.",
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useToggleStaffActive() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateStaff(id, { isActive }),
    onSuccess: (member) => {
      void queryClient.invalidateQueries({ queryKey: STAFF_KEY });
      pushToast(
        member.isActive
          ? `${member.fullName} diaktifkan kembali.`
          : `${member.fullName} dinonaktifkan.`,
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}

export function useToggleBarberActive() {
  const queryClient = useQueryClient();
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateBarber(id, { isActive }),
    onSuccess: (barber) => {
      void queryClient.invalidateQueries({ queryKey: BARBERS_KEY });
      pushToast(
        barber.isActive
          ? `${barber.name} diaktifkan kembali.`
          : `${barber.name} dinonaktifkan.`,
        "success",
      );
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
