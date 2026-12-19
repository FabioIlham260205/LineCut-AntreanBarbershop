import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { Card } from "@/components/ui/Card";
import { LinkButton } from "@/components/ui/LinkButton";
import { createBooking } from "@/features/booking/api";
import { BookingForm } from "@/features/booking/components/BookingForm";
import { getErrorMessage } from "@/lib/api/client";
import { useServices } from "@/features/catalog/hooks";
import { useBarbershop } from "@/hooks/useBarbershop";
import { setBookingTrackingCode, setLastBookingCode } from "@/lib/storage";
import type { BookingFormValues } from "@/lib/validators/booking";
import styles from "./BookingPage.module.css";

export default function BookingPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const barbershopQuery = useBarbershop();
  const servicesQuery = useServices();

  const services = servicesQuery.data ?? [];
  const durations = services.map((service) => service.durationMinutes);
  const durationLabel =
    durations.length === 0
      ? "Sesuai layanan"
      : Math.min(...durations) === Math.max(...durations)
        ? `${durations[0]} menit`
        : `${Math.min(...durations)} - ${Math.max(...durations)} menit`;
  const branchName = barbershopQuery.data?.barbershop.name ?? "Imam Babershop - Probolinggo";

  const mutation = useMutation({
    mutationFn: createBooking,
    onSuccess: (booking) => {
      setLastBookingCode(booking.code);
      if (booking.trackingCode) {
        setBookingTrackingCode(booking.code, booking.trackingCode);
      }
      queryClient.setQueryData(["booking", booking.code], booking);
      navigate(`/booking/${booking.code}`, { replace: true, state: { justCreated: true } });
    },
  });

  const handleSubmit = (values: BookingFormValues) => {
    mutation.reset();
    mutation.mutate(values);
  };

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader
        eyebrow="Booking"
        title="Ambil antrean potong rambut"
        description="Isi data kunjungan, lalu simpan kode booking yang muncul. Nomor antrean akan langsung aktif."
        action={
          <LinkButton to="/queue" variant="secondary">
            Sudah punya kode?
          </LinkButton>
        }
      />

      <div className={styles.grid}>
        <Card className={styles.formCard}>
          <BookingForm
            onSubmit={handleSubmit}
            isSubmitting={mutation.isPending}
            formError={mutation.isError ? getErrorMessage(mutation.error) : null}
          />
        </Card>

        <aside className={styles.aside}>
          <Card>
            <p className={styles.eyebrow}>Ringkasan</p>
            <h2 className={styles.serviceTitle}>Potong rambut</h2>
            <ul className={styles.list}>
              <li>
                <span>Durasi layanan</span>
                <strong>{durationLabel}</strong>
              </li>
              <li>
                <span>Lokasi</span>
                <strong>{branchName}</strong>
              </li>
              <li>
                <span>Pembayaran</span>
                <strong>Di tempat</strong>
              </li>
              <li>
                <span>Pembatalan</span>
                <strong>Selama menunggu</strong>
              </li>
            </ul>
          </Card>

          <Card className={styles.tipCard}>
            <p className={styles.eyebrow}>Tips</p>
            <p className={styles.tip}>
              Datang sekitar 10 menit sebelum slot pilihanmu. Kalau antrean sedang padat, kamu
              bisa memantau posisi dari halaman <strong>Cek Antrean</strong>.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
