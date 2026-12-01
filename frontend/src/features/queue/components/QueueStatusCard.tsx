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
  const positionLabel =
    queue.position === 0 ? "Giliranmu" : `${queue.position} antrean lagi`;
  const pollSeconds = Math.round(env.queuePollInterval / 1000);

  return (
    <Card className={styles.card}>
      <div className={styles.head}>
        <div>
          <p className={styles.label}>Kode booking</p>
          <p className={styles.code}>{queue.code}</p>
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
          <dt>Sedang dilayani</dt>
          <dd>{queue.nowServing ? `No. ${queue.nowServing}` : "—"}</dd>
        </div>
        <div>
          <dt>Total menunggu</dt>
          <dd>{queue.waitingCount} orang</dd>
        </div>
        <div>
          <dt>Estimasi tunggu</dt>
          <dd>{formatWait(queue.estimatedWaitMinutes)}</dd>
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
