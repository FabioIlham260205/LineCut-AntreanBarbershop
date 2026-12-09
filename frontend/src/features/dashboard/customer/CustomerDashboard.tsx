import { LinkButton } from "@/components/ui/LinkButton";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useBooking } from "@/features/booking/hooks/useBooking";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateId, formatTimeSlot, formatWait } from "@/lib/date";
import { getLastBookingCode, getSavedBookingCodes } from "@/lib/storage";
import { isFinalBookingStatus } from "@/types/booking";
import styles from "./CustomerDashboard.module.css";

export default function CustomerDashboard() {
  const lastCode = getLastBookingCode();
  const savedCodes = getSavedBookingCodes();
  const bookingQuery = useBooking(lastCode);

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader
        eyebrow="Antrean saya"
        title="Ringkasan antrean terakhirmu"
        description="Pantau booking terakhir tanpa perlu mengetik ulang kode."
        action={<LinkButton to="/booking">Booking baru</LinkButton>}
      />

      {!lastCode ? (
        <EmptyState
          icon="✂"
          title="Belum ada antrean tersimpan"
          description="Setelah kamu booking, kode dan status antrean akan muncul otomatis di halaman ini."
          action={<LinkButton to="/booking">Ambil antrean pertama</LinkButton>}
        />
      ) : bookingQuery.isLoading ? (
        <Card className={styles.loadingCard}>
          <Skeleton width="8rem" height="1rem" />
          <Skeleton width="12rem" height="3rem" />
          <Skeleton width="100%" height="1rem" />
        </Card>
      ) : bookingQuery.isError || !bookingQuery.data ? (
        <Alert tone="error" title="Gagal memuat antrean terakhir">
          {getErrorMessage(bookingQuery.error)}
        </Alert>
      ) : (
        <div className={styles.grid}>
          <Card className={styles.summary}>
            <div className={styles.summaryHead}>
              <div>
                <p className={styles.label}>Kode booking</p>
                <p className={styles.code}>{bookingQuery.data.code}</p>
              </div>
              <StatusBadge status={bookingQuery.data.status} />
            </div>

            <div className={styles.numberRow}>
              <div>
                <p className={styles.label}>Nomor antrean</p>
                <p className={styles.number}>{bookingQuery.data.queueNumber ?? "—"}</p>
              </div>
              <div className={styles.waitBox}>
                <p className={styles.label}>Estimasi tunggu</p>
                <p className={styles.wait}>{formatWait(bookingQuery.data.estimatedWaitMinutes)}</p>
              </div>
            </div>

            <dl className={styles.details}>
              <div>
                <dt>Tanggal</dt>
                <dd>{formatDateId(bookingQuery.data.visitDate)}</dd>
              </div>
              <div>
                <dt>Jam</dt>
                <dd>{formatTimeSlot(bookingQuery.data.timeSlot)}</dd>
              </div>
              <div>
                <dt>Layanan</dt>
                <dd>Potong rambut</dd>
              </div>
            </dl>

            <div className={styles.actions}>
              <LinkButton to={`/queue/${bookingQuery.data.code}`}>Pantau antrean</LinkButton>
              <LinkButton to={`/booking/${bookingQuery.data.code}`} variant="secondary">
                Detail booking
              </LinkButton>
            </div>

            {isFinalBookingStatus(bookingQuery.data.status) ? (
              <p className={styles.finishedNote}>
                Antrean ini sudah selesai atau tidak aktif. Kamu bisa membuat booking baru kapan
                saja.
              </p>
            ) : null}
          </Card>

          <aside className={styles.aside}>
            <Card>
              <p className={styles.label}>Kode tersimpan</p>
              <div className={styles.codeList}>
                {savedCodes.map((code) => (
                  <LinkButton key={code} to={`/booking/${code}`} variant="ghost">
                    {code}
                  </LinkButton>
                ))}
              </div>
            </Card>

            <Card className={styles.tipCard}>
              <p className={styles.label}>Ingat</p>
              <p className={styles.tip}>
                Pembatalan hanya bisa dilakukan selama status antrean masih{" "}
                <strong>Menunggu</strong>. Setelah dipanggil, antrean tidak dapat dibatalkan dari
                halaman customer.
              </p>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
