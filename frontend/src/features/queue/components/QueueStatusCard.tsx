import { StatusBadge } from "@/components/shared/StatusBadge";
import { Card } from "@/components/ui/Card";
import { env } from "@/config/env";
import { formatClockId, formatWait } from "@/lib/date";
import type { QueueStatus } from "@/types/queue";
import { QueueProgress } from "./QueueProgress";
import styles from "./QueueStatusCard.module.css";

interface QueueStatusCardProps {
  queue: QueueStatus;
  isFetching: boolean;
}

export function QueueStatusCard({ queue, isFetching }: QueueStatusCardProps) {
  const isFinal =
    queue.status === "SELESAI" ||
    queue.status === "DIBATALKAN" ||
    queue.status === "NO_SHOW";
  const positionLabel =
    queue.status === "DILAYANI"
      ? "Sedang dilayani"
      : queue.status === "DIPANGGIL"
        ? "Segera ke barber"
        : isFinal
          ? "—"
          : queue.position <= 1
            ? "Giliranmu"
            : `${queue.position} antrean lagi`;
  const pollSeconds = Math.round(env.queuePollInterval / 1000);

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div>
          <p className={styles.label}>{queue.bookingCode ? "Kode booking" : "Kode antrean"}</p>
          <p className={styles.code}>{queue.bookingCode ?? queue.queueCode}</p>
        </div>
        <StatusBadge status={queue.status} />
      </div>

      <div className={styles.hero}>
        <div>
          <p className={styles.label}>Nomor antrean</p>
          <p className={styles.number}>{queue.queueNumber}</p>
        </div>
        <div className={styles.positionBox}>
          <p className={styles.label}>Posisi</p>
          <p className={styles.position}>{positionLabel}</p>
          <p className={styles.wait}>Estimasi {formatWait(queue.estimatedWaitMinutes)}</p>
        </div>
      </div>

      <QueueProgress status={queue.status} />

      <dl className={styles.meta}>
        <div>
          <dt>Total antrean</dt>
          <dd>{queue.total} orang</dd>
        </div>
        <div>
          <dt>Estimasi tunggu</dt>
          <dd>{formatWait(queue.estimatedWaitMinutes)}</dd>
        </div>
        <div>
          <dt>Layanan</dt>
          <dd>{queue.serviceName}</dd>
        </div>
        <div>
          <dt>Diperbarui</dt>
          <dd>{formatClockId(queue.updatedAt)}</dd>
        </div>
      </dl>

      <p className={styles.refresh} aria-live="polite">
        {isFetching
          ? "Memperbarui status…"
          : `Diperbarui otomatis setiap ${pollSeconds} detik.`}
      </p>
    </Card>
  );
}
