import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { getErrorMessage } from "@/lib/api/client";
import type { Booking, BookingStatus } from "@/types/booking";
import type { BookingAction } from "../adminApi";
import { useAdminBooking, useAdminBookingAction } from "../hooks/useAdminBookings";
import styles from "./AdminBookingDetailPage.module.css";

const STATUS_LABEL: Record<BookingStatus, string> = {
  MENUNGGU_KONFIRMASI: "Menunggu",
  TERKONFIRMASI: "Dikonfirmasi",
  CHECK_IN: "Check-in",
  SELESAI: "Selesai",
  DIBATALKAN: "Batal",
  NO_SHOW: "No-show",
};

function statusTone(status: BookingStatus): BadgeTone {
  switch (status) {
    case "SELESAI":
    case "TERKONFIRMASI":
      return "green";
    case "MENUNGGU_KONFIRMASI":
    case "CHECK_IN":
      return "gold";
    default:
      return "red";
  }
}

function actionsFor(status: BookingStatus): { action: BookingAction; label: string; tone: "primary" | "danger" }[] {
  const out: { action: BookingAction; label: string; tone: "primary" | "danger" }[] = [];
  if (status === "MENUNGGU_KONFIRMASI") {
    out.push({ action: "confirm", label: "Konfirmasi", tone: "primary" });
  }
  if (status === "TERKONFIRMASI") {
    out.push({ action: "check-in", label: "Check-in", tone: "primary" });
  }
  if (["MENUNGGU_KONFIRMASI", "TERKONFIRMASI", "CHECK_IN"].includes(status)) {
    out.push({ action: "cancel", label: "Batalkan booking", tone: "danger" });
  }
  return out;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Detail({ booking }: { booking: Booking }) {
  return (
    <dl className={styles.dl}>
      <Row label="Kode booking" value={booking.code} />
      <Row label="Kode antrean" value={booking.queueCode ?? "-"} />
      <Row label="Nama pelanggan" value={booking.customerName} />
      <Row label="Nomor HP" value={booking.phone} />
      <Row label="Tanggal kunjungan" value={booking.visitDate} />
      <Row label="Jam slot" value={booking.timeSlot} />
      <Row label="Layanan" value={booking.serviceName} />
      <Row label="Barber" value={booking.barberName ?? "Belum ditetapkan"} />
      <Row label="Nomor antrean" value={booking.queueNumber != null ? String(booking.queueNumber) : "-"} />
      <Row label="Posisi antrean" value={String(booking.position)} />
      <Row label="Estimasi tunggu" value={`${booking.estimatedWaitMinutes} menit`} />
    </dl>
  );
}

const ACTION_COPY: Record<BookingAction, { title: string; desc: string; confirm: string }> = {
  "check-in": { title: "Check-in booking?", desc: "Pelanggan akan ditandai sudah hadir (check-in).", confirm: "Ya, check-in" },
  cancel: { title: "Batalkan booking?", desc: "Booking akan dibatalkan. Tindakan ini tidak bisa dibatalkan.", confirm: "Ya, batalkan" },
  confirm: { title: "Konfirmasi booking?", desc: "Booking akan dikonfirmasi dan siap untuk check-in.", confirm: "Ya, konfirmasi" },
};

export default function AdminBookingDetailPage() {
  const { code = "" } = useParams();
  const query = useAdminBooking(code);
  const action = useAdminBookingAction(code);
  const [pending, setPending] = useState<BookingAction | null>(null);

  const booking = query.data;
  const available = booking ? actionsFor(booking.bookingStatus) : [];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Detail Booking</h1>
          <p className={styles.lead}>Lihat informasi booking dan lakukan aksi operasional.</p>
        </div>
        <Link className={styles.back} to="/admin/bookings">← Kembali ke daftar</Link>
      </header>

      {query.isLoading ? (
        <div className={styles.card}><Skeleton width="100%" height="16rem" /></div>
      ) : query.isError || !booking ? (
        <Alert tone="error" title="Gagal memuat booking">
          <p>{query.isError ? getErrorMessage(query.error) : "Booking tidak ditemukan."}</p>
          <Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>
            {query.isFetching ? "Memuat ulang..." : "Coba lagi"}
          </Button>
        </Alert>
      ) : (
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div>
              <p className={styles.code}>{booking.code}</p>
              <p className={styles.sub}>Dibuat {booking.createdAt ? new Date(booking.createdAt).toLocaleString("id-ID") : "-"}</p>
            </div>
            <Badge tone={statusTone(booking.bookingStatus)}>{STATUS_LABEL[booking.bookingStatus]}</Badge>
          </div>
          <Detail booking={booking} />
          {available.length > 0 ? (
            <div className={styles.actions}>
              {available.map((item) => (
                <Button
                  key={item.action}
                  variant={item.tone === "danger" ? "secondary" : "primary"}
                  onClick={() => setPending(item.action)}
                  disabled={action.isPending}
                >
                  {item.label}
                </Button>
              ))}
            </div>
          ) : (
            <p className={styles.note}>Tidak ada aksi tersedia untuk status ini.</p>
          )}
        </section>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending ? ACTION_COPY[pending].title : ""}
        description={pending ? ACTION_COPY[pending].desc : ""}
        confirmLabel={pending ? ACTION_COPY[pending].confirm : "Lanjutkan"}
        tone={pending === "check-in" ? "primary" : "danger"}
        isLoading={action.isPending}
        onConfirm={() => {
          if (!pending) return;
          action.mutate(pending, { onSuccess: () => setPending(null) });
        }}
        onClose={() => setPending(null)}
      />
    </div>
  );
}
