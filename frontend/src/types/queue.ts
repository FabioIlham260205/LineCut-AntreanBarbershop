import type { BookingStatus } from "./booking";

export interface QueueStatus {
  code: string;
  queueNumber: number;
  /** Posisi saat ini di antrean. 0 berarti sedang dipanggil/dilayani. */
  position: number;
  waitingCount: number;
  estimatedWaitMinutes: number;
  status: BookingStatus;
  nowServing: number | null;
  updatedAt: string;
}

export interface QueueSummary {
  nowServing: number | null;
  waitingCount: number;
  updatedAt: string;
}
