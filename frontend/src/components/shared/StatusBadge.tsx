import type { BookingStatus } from "@/types/booking";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";

const STATUS_LABELS: Record<BookingStatus, string> = {
  WAITING: "Menunggu",
  CALLED: "Dipanggil",
  IN_SERVICE: "Sedang dilayani",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
  NO_SHOW: "Tidak hadir",
};

const STATUS_TONES: Record<BookingStatus, BadgeTone> = {
  WAITING: "gold",
  CALLED: "blue",
  IN_SERVICE: "green",
  COMPLETED: "neutral",
  CANCELLED: "red",
  NO_SHOW: "neutral",
};

interface StatusBadgeProps {
  status: BookingStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <Badge tone={STATUS_TONES[status]}>{STATUS_LABELS[status]}</Badge>;
}
