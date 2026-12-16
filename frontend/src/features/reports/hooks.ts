import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import { downloadReportsCsv, getAdminReports } from "./api";

const KEY = ["admin", "reports"] as const;

export function useAdminReports(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: [...KEY, from, to],
    queryFn: () => getAdminReports(from, to),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useExportReports() {
  const { pushToast } = useToast();

  return useMutation({
    mutationFn: ({ from, to }: { from: string; to: string }) =>
      downloadReportsCsv(from, to),
    onSuccess: (blob, variables) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `linecut-report-${variables.from}-${variables.to}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      // Give the browser a tick to start the download before releasing the URL.
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      pushToast("Laporan CSV berhasil diunduh.", "success");
    },
    onError: (error) => {
      pushToast(getErrorMessage(error), "error");
    },
  });
}
