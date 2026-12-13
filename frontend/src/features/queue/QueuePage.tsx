import { useLocation, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { QueueLookupForm } from "@/features/queue/components/QueueLookupForm";
import { QueueStatusCard } from "@/features/queue/components/QueueStatusCard";
import { useQueueStatus } from "@/hooks/useQueueStatus";
import { getErrorMessage } from "@/lib/api/client";
import { getLastBookingCode, setLastBookingCode } from "@/lib/storage";
import { isApiError } from "@/types/api";
import { isFinalBookingStatus } from "@/types/booking";
import styles from "./QueuePage.module.css";

export default function QueuePage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const justCreated = Boolean(
    (location.state as { justCreated?: boolean } | null)?.justCreated,
  );

  const activeCode = (code ?? getLastBookingCode() ?? "").trim().toUpperCase();
  const queueQuery = useQueueStatus(activeCode || null);

  const handleLookup = (value: string) => {
    setLastBookingCode(value);
    navigate(`/queue/${encodeURIComponent(value)}`);
  };

  const notFound = isApiError(queueQuery.error) && queueQuery.error.status === 404;

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader
        eyebrow="Cek antrean"
        title="Posisi antreanmu, real-time"
        description="Masukkan kode booking untuk melihat posisi, estimasi tunggu, dan status layanan."
        action={
          <div className={styles.headerActions}>
            <LinkButton to="/queue/walk-in" variant="secondary">
              Walk-in
            </LinkButton>
            <LinkButton to="/booking">Booking baru</LinkButton>
          </div>
        }
      />

      {justCreated ? (
        <Alert tone="success" title="Nomor antrean berhasil dibuat" className={styles.success}>
          Nomor <strong>{activeCode}</strong> sudah aktif. Simpan halaman ini untuk memantau
          posisi antreanmu.
        </Alert>
      ) : null}

      <Card className={styles.lookupCard}>
        <QueueLookupForm
          key={activeCode}
          initialValue={activeCode}
          onSubmit={handleLookup}
        />
      </Card>

      <div className={styles.result}>
        {!activeCode ? (
          <EmptyState
            icon="☕"
            title="Belum ada kode booking"
            description="Ambil antrean dulu, lalu kode booking akan otomatis tersimpan di halaman ini."
            action={<LinkButton to="/booking">Ambil antrean</LinkButton>}
          />
        ) : queueQuery.isLoading ? (
          <Card className={styles.loadingCard}>
            <Skeleton width="8rem" height="1rem" />
            <Skeleton width="12rem" height="4.5rem" />
            <Skeleton width="100%" height="1rem" />
            <Skeleton width="70%" height="1rem" />
          </Card>
        ) : queueQuery.isError ? (
          <Card>
            <Alert
              tone="error"
              title={notFound ? "Kode tidak ditemukan" : "Gagal memuat antrean"}
            >
              {notFound
                ? `Kode ${activeCode} tidak terdaftar. Periksa kembali kode booking kamu.`
                : getErrorMessage(queueQuery.error)}
            </Alert>
            <div className={styles.errorActions}>
              <Button variant="secondary" onClick={() => void queueQuery.refetch()}>
                Coba lagi
              </Button>
              <LinkButton to={`/booking/${activeCode}`} variant="ghost">
                Lihat detail booking
              </LinkButton>
            </div>
          </Card>
        ) : queueQuery.data ? (
          <>
            <QueueStatusCard queue={queueQuery.data} isFetching={queueQuery.isFetching} />

            <div className={styles.actions}>
              {queueQuery.data.bookingCode ? (
                <LinkButton
                  to={`/booking/${queueQuery.data.bookingCode}`}
                  variant="secondary"
                >
                  Lihat detail booking
                </LinkButton>
              ) : null}
              {isFinalBookingStatus(queueQuery.data.status) ? (
                <LinkButton to="/booking">Booking lagi</LinkButton>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
