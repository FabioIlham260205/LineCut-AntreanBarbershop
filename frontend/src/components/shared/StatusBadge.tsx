import type { BookingStatus, QueueStatus } from "@linecut/shared";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";

type AnyStatus = BookingStatus | QueueStatus;

const STATUS_LABELS: Record<AnyStatus, string> = {
  MENUNGGU_KONFIRMASI: "Menunggu konfirmasi",
  TERKONFIRMASI: "Terkonfirmasi",
  CHECK_IN: "Check-in",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
  NO_SHOW: "Tidak hadir",
  MENUNGGU: "Menunggu",
  DIPANGGIL: "Dipanggil",
  DILAYANI: "Sedang dilayani",
};

const STATUS_TONES: Record<AnyStatus, BadgeTone> = {
  MENUNGGU_KONFIRMASI: "gold",
  TERKONFIRMASI: "blue",
  CHECK_IN: "blue",
  SELESAI: "neutral",
  DIBATALKAN: "red",
  NO_SHOW: "neutral",
  MENUNGGU: "gold",
  DIPANGGIL: "blue",
  DILAYANI: "green",
};

interface StatusBadgeProps {
  status: AnyStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
