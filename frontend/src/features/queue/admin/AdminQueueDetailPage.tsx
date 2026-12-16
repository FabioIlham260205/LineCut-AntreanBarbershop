import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { ButtonVariant } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { getErrorMessage } from "@/lib/api/client";
import {
  formatClockId,
  formatDateId,
  formatDateTimeId,
} from "@/lib/date";
import { formatRupiah } from "@/lib/format";
import type {
  AdminQueueAction,
  AdminQueueActionInput,
  AdminQueueDetail,
  AdminQueueEvent,
} from "@/types/admin-queue";
import { useAdminQueue, useAdminQueueAction } from "../adminHooks";
import { QueueActionDialog } from "./QueueActionDialog";
import styles from "./AdminQueueDetailPage.module.css";

interface AvailableAction {
  action: AdminQueueAction;
  label: string;
  tone: ButtonVariant;
}

function actionsFor(status: AdminQueueDetail["status"]): AvailableAction[] {
  switch (status) {
    case "MENUNGGU":
      return [
        { action: "call", label: "Panggil antrean", tone: "primary" },
        { action: "notify", label: "Kirim notifikasi", tone: "secondary" },
        { action: "cancel", label: "Batalkan", tone: "secondary" },
      ];
    case "DIPANGGIL":
      return [
        { action: "start", label: "Mulai layani", tone: "primary" },
        { action: "call", label: "Panggil ulang", tone: "secondary" },
        { action: "no-show", label: "Tandai no-show", tone: "secondary" },
        { action: "cancel", label: "Batalkan", tone: "secondary" },
      ];
    case "DILAYANI":
      return [{ action: "finish", label: "Selesaikan", tone: "primary" }];
    default:
      return [];
  }
}

const EVENT_LABEL: Record<string, string> = {
  CREATE: "Antrean dibuat",
  CALL: "Dipanggil",
  START: "Mulai dilayani",
  FINISH: "Selesai",
  CANCEL: "Dibatalkan",
  NO_SHOW: "Tidak hadir",
  SEND_TEN_MINUTES: "Notifikasi 10 menit",
};

function sourceLabel(source: AdminQueueDetail["source"]): string {
  return source === "BOOKING" ? "Booking" : "Walk-in";
}

function timeOrDash(iso: string | null): string {
  return iso ? formatClockId(iso) : "—";
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function DetailCard({ queue }: { queue: AdminQueueDetail }) {
  return (
    <dl className={styles.dl}>
      <Row label="Pelanggan" value={queue.customer.name} />
      <Row label="Nomor HP" value={queue.customer.phone} />
      <Row label="Tipe pelanggan" value={queue.customer.isRegistered ? "Terdaftar" : "Guest / walk-in"} />
      <Row label="Sumber antrean" value={sourceLabel(queue.source)} />
      <Row label="Layanan" value={queue.service.name || queue.serviceName} />
      <Row label="Durasi" value={`${queue.service.durationMinutes} menit`} />
      <Row label="Harga" value={formatRupiah(queue.service.price)} />
      <Row label="Barber" value={queue.barber?.name ?? "Belum ditentukan"} />
      <Row label="Kursi" value={queue.barber?.chairNumber ? `Kursi ${queue.barber.chairNumber}` : "—"} />
      <Row label="Tanggal antrean" value={formatDateId(queue.queueDate)} />
      <Row label="Nomor antrean" value={String(queue.queueNumber)} />
      <Row label="Estimasi mulai" value={queue.estimatedStartAt ? formatClockId(queue.estimatedStartAt) : "—"} />
      <Row label="Kode booking" value={queue.booking?.bookingCode ?? "—"} />
      <Row label="Jumlah panggilan" value={`${queue.callCount} kali`} />
      <Row label="Catatan" value={queue.notes ?? "—"} />
    </dl>
  );
}

function Timeline({ events }: { events: AdminQueueEvent[] }) {
  if (events.length === 0) {
    return <p className={styles.note}>Belum ada riwayat untuk antrean ini.</p>;
  }

  return (
    <ol className={styles.timeline}>
      {events.map((event) => (
        <li key={event.id} className={styles.timelineItem}>
          <span className={styles.dot} aria-hidden="true" />
          <div className={styles.timelineBody}>
            <div className={styles.timelineHead}>
              <strong>{EVENT_LABEL[event.action] ?? event.action}</strong>
              <time dateTime={event.createdAt}>{formatDateTimeId(event.createdAt)}</time>
            </div>
            <p>{event.description ?? "—"}</p>
            <span className={styles.actor}>
              {event.actorName ?? event.actorType}
              {event.category === "NOTIFICATION" ? " · Notifikasi" : ""}
            </span>
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function AdminQueueDetailPage() {
  const { id } = useParams<{ id: string }>();
  const query = useAdminQueue(id);
  const action = useAdminQueueAction();
  const [pending, setPending] = useState<AdminQueueAction | null>(null);

  const queue = query.data;
  const available = queue ? actionsFor(queue.status) : [];

  const handleConfirm = (input: AdminQueueActionInput) => {
    if (!queue || !pending) return;

    action.mutate(
      { id: queue.id, action: pending, input },
      { onSuccess: () => setPending(null) },
    );
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Detail Antrean</h1>
          <p className={styles.lead}>
            Periksa data pelanggan, riwayat status, dan jalankan aksi operasional antrean.
          </p>
        </div>
        <Link className={styles.back} to="/admin/queue">
          ← Kembali ke daftar
        </Link>
      </header>

      {query.isLoading ? (
        <div className={styles.card}>
          <Skeleton width="100%" height="16rem" />
        </div>
      ) : query.isError || !queue ? (
        <Alert tone="error" title="Gagal memuat antrean">
          <p>{query.isError ? getErrorMessage(query.error) : "Antrean tidak ditemukan."}</p>
          <Button
            variant="secondary"
            onClick={() => void query.refetch()}
            disabled={query.isFetching}
          >
            {query.isFetching ? "Memuat ulang..." : "Coba lagi"}
          </Button>
        </Alert>
      ) : (
        <>
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <p className={styles.code}>{queue.queueCode}</p>
                <p className={styles.sub}>
                  {queue.trackingCode} · Dibuat {formatDateTimeId(queue.createdAt)}
                </p>
              </div>
              <StatusBadge status={queue.status} />
            </div>

            <div className={styles.summary}>
              <div>
                <span className={styles.summaryLabel}>Pelanggan</span>
                <strong>{queue.customer.name}</strong>
              </div>
              <div>
                <span className={styles.summaryLabel}>Layanan</span>
                <strong>{queue.service.name || queue.serviceName}</strong>
              </div>
              <div>
                <span className={styles.summaryLabel}>Barber</span>
                <strong>{queue.barber?.name ?? "Belum ditentukan"}</strong>
              </div>
              <div>
                <span className={styles.summaryLabel}>Estimasi mulai</span>
                <strong>
                  {queue.estimatedStartAt
                    ? formatClockId(queue.estimatedStartAt)
                    : "—"}
                </strong>
              </div>
            </div>

            <DetailCard queue={queue} />

            {available.length > 0 ? (
              <div className={styles.actions}>
                {available.map((item) => (
                  <Button
                    key={item.action}
                    variant={item.tone}
                    onClick={() => setPending(item.action)}
                    disabled={action.isPending}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
            ) : (
              <p className={styles.note}>
                Tidak ada aksi tersedia. Antrean ini sudah berada pada status akhir.
              </p>
            )}
          </section>

          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <h2 className={styles.sectionTitle}>Riwayat Antrean</h2>
                <p className={styles.sub}>
                  Jejak audit perubahan status dan notifikasi terbaru.
                </p>
              </div>
            </div>
            <Timeline events={queue.events} />
          </section>

          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Waktu Penting</h2>
            <dl className={styles.times}>
              <Row label="Check-in" value={timeOrDash(queue.checkedInAt)} />
              <Row label="Dipanggil" value={timeOrDash(queue.calledAt)} />
              <Row label="Mulai dilayani" value={timeOrDash(queue.startedAt)} />
              <Row label="Selesai" value={timeOrDash(queue.finishedAt)} />
              <Row label="Dibatalkan" value={timeOrDash(queue.cancelledAt)} />
              <Row label="No-show" value={timeOrDash(queue.noShowAt)} />
            </dl>
          </section>
        </>
      )}

      <QueueActionDialog
        open={pending !== null}
        queue={queue ?? null}
        action={pending}
        isPending={action.isPending}
        onConfirm={handleConfirm}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
