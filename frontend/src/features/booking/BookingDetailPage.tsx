import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useParams } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useToast } from "@/components/shared/toast-context";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/LinkButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { cancelBooking } from "@/features/booking/api";
import { CancelBookingDialog } from "@/features/booking/components/CancelBookingDialog";
import { useBooking } from "@/features/booking/hooks/useBooking";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateId, formatTimeSlot, formatWait } from "@/lib/date";
import { isApiError } from "@/types/api";
import type { Booking } from "@/types/booking";
import styles from "./BookingDetailPage.module.css";

const STATUS_HINTS: Record<Booking["status"], string> = {
  MENUNGGU: "Antreanmu masih menunggu. Pantau posisi secara berkala dan datang saat nomor mendekat.",
  DIPANGGIL: "Nomor kamu sedang dipanggil. Segera menuju kasir atau kursi barber.",
  DILAYANI: "Kamu sedang dilayani. Nikmati prosesnya.",
  SELESAI: "Layanan sudah selesai. Terima kasih sudah datang ke LineCut.",
  DIBATALKAN: "Antrean ini sudah dibatalkan dan tidak aktif lagi.",
  NO_SHOW: "Antrean ditandai tidak hadir karena nomor sudah terlewat.",
};

export default function BookingDetailPage() {
  const { code } = useParams<{ code: string }>();
  const normalizedCode = code?.trim().toUpperCase() ?? null;
  const location = useLocation();
  const { pushToast } = useToast();
  const queryClient = useQueryClient();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const bookingQuery = useBooking(normalizedCode);

  const cancelMutation = useMutation({
    mutationFn: (bookingCode: string) => cancelBooking(bookingCode),
    onSuccess: (booking) => {
      queryClient.setQueryData<Booking>(["booking", booking.code], booking);
      void queryClient.invalidateQueries({ queryKey: ["queue", booking.code] });
      setConfirmOpen(false);
      pushToast("Antrean berhasil dibatalkan.", "success");
    },
    onError: (error) => {
      setConfirmOpen(false);
      pushToast(getErrorMessage(error), "error");
    },
  });

  if (!normalizedCode) {
    return (
      <div className={`container page ${styles.page}`}>
        <PageHeader eyebrow="Detail booking" title="Kode booking tidak ada" />
        <Alert tone="error">
          Buka halaman ini dari link booking atau masukkan kode di halaman Cek Antrean.
        </Alert>
        <div className={styles.errorActions}>
          <LinkButton to="/queue">Cek antrean</LinkButton>
        </div>
      </div>
    );
  }

  if (bookingQuery.isLoading) {
    return (
      <div className={`container page ${styles.page}`}>
        <Skeleton width="10rem" height="0.9rem" />
        <Skeleton width="18rem" height="2.4rem" className={styles.titleSkeleton} />
        <Card className={styles.loadingCard}>
          <Skeleton width="6rem" height="1rem" />
          <Skeleton width="9rem" height="4rem" className={styles.titleSkeleton} />
          <Skeleton width="100%" height="1rem" />
          <Skeleton width="80%" height="1rem" />
        </Card>
      </div>
    );
  }

  if (bookingQuery.isError || !bookingQuery.data) {
    const notFound = isApiError(bookingQuery.error) && bookingQuery.error.status === 404;

    return (
      <div className={`container page ${styles.page}`}>
        <PageHeader eyebrow="Detail booking" title="Booking tidak ditemukan" />
        <Alert tone="error" title={notFound ? "Kode tidak terdaftar" : "Gagal memuat booking"}>
          {notFound
            ? `Kode ${normalizedCode} tidak ditemukan. Periksa kembali kode booking kamu.`
            : getErrorMessage(bookingQuery.error)}
        </Alert>
        <div className={styles.errorActions}>
          <Button variant="secondary" onClick={() => void bookingQuery.refetch()}>
            Coba lagi
          </Button>
          <LinkButton to="/queue">Cek kode lain</LinkButton>
        </div>
      </div>
    );
  }

  const booking = bookingQuery.data;
  const justCreated = Boolean(
    (location.state as { justCreated?: boolean } | null)?.justCreated,
  );
  const canCancel = booking.status === "MENUNGGU";
  const positionLabel =
    booking.status === "DILAYANI"
      ? "Sedang dilayani"
      : booking.status === "DIPANGGIL"
        ? "Segera ke barber"
        : booking.status === "SELESAI" ||
            booking.status === "DIBATALKAN" ||
            booking.status === "NO_SHOW"
          ? "—"
          : booking.position <= 1
            ? "Giliranmu"
            : `${booking.position} lagi`;

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader
        eyebrow="Detail booking"
        title="Antrean kamu sudah tercatat"
        description="Simpan kode booking ini. Kamu bisa membuka halaman ini lagi kapan saja."
        action={
          <LinkButton to={`/queue/${booking.code}`} variant="secondary">
            Lihat status antrean
          </LinkButton>
        }
      />

      {justCreated ? (
        <Alert tone="success" title="Booking berhasil" className={styles.successAlert}>
          Nomor antreanmu sudah aktif. Datang sesuai slot dan tunjukkan kode booking ke kasir.
        </Alert>
      ) : null}

      <div className={styles.grid}>
        <Card className={styles.ticket}>
          <div className={styles.ticketHeader}>
            <div>
              <p className={styles.label}>Kode booking</p>
              <p className={styles.code}>{booking.code}</p>
            </div>
            <StatusBadge status={booking.status} />
          </div>

          <div className={styles.queueRow}>
            <div>
              <p className={styles.label}>Nomor antrean</p>
              <p className={styles.queueNumber}>{booking.queueNumber ?? "—"}</p>
            </div>
            <div className={styles.positionBox}>
              <p className={styles.label}>Posisi</p>
              <p className={styles.position}>
                {positionLabel}
              </p>
            </div>
          </div>

          <dl className={styles.details}>
            <div>
              <dt>Nama</dt>
              <dd>{booking.customerName}</dd>
            </div>
            <div>
              <dt>Nomor HP</dt>
              <dd>{booking.phone}</dd>
            </div>
            <div>
              <dt>Tanggal</dt>
              <dd>{formatDateId(booking.visitDate)}</dd>
            </div>
            <div>
              <dt>Jam</dt>
              <dd>{formatTimeSlot(booking.timeSlot)}</dd>
            </div>
            <div>
              <dt>Layanan</dt>
              <dd>Potong rambut</dd>
            </div>
            <div>
              <dt>Estimasi tunggu</dt>
              <dd>{formatWait(booking.estimatedWaitMinutes)}</dd>
            </div>
          </dl>

          <div className={styles.actions}>
            <LinkButton to={`/queue/${booking.code}`}>Pantau antrean</LinkButton>
            {canCancel ? (
              <Button variant="danger" onClick={() => setConfirmOpen(true)}>
                Batalkan antrean
              </Button>
            ) : null}
          </div>
        </Card>

        <aside className={styles.aside}>
          <Card>
            <p className={styles.label}>Status saat ini</p>
            <div className={styles.statusLine}>
              <StatusBadge status={booking.status} />
            </div>
            <p className={styles.hint}>{STATUS_HINTS[booking.status]}</p>
          </Card>

          <Card className={styles.tipCard}>
            <p className={styles.label}>Yang perlu dibawa</p>
            <ul className={styles.tipList}>
              <li>Tunjukkan kode booking ke kasir.</li>
              <li>Datang 10 menit sebelum jam kunjungan.</li>
              <li>Kalau berubah pikiran, batalkan selama status masih menunggu.</li>
            </ul>
            <LinkButton to="/booking" variant="secondary" fullWidth>
              Booking untuk orang lain
            </LinkButton>
          </Card>
        </aside>
      </div>

      <CancelBookingDialog
        open={confirmOpen}
        bookingCode={booking.code}
        isPending={cancelMutation.isPending}
        onConfirm={() => cancelMutation.mutate(booking.code)}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  );
}
