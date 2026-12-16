import { useEffect } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { PageHeader } from "@/components/shared/PageHeader";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LinkButton } from "@/components/ui/LinkButton";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useBarbers, useServices } from "@/features/catalog/hooks";
import { useCreateWalkIn, useQueueSummary } from "@/features/queue/hooks";
import { createEmptyWalkInForm, walkInSchema } from "@/features/queue/validators";
import type { WalkInFormValues } from "@/features/queue/validators";
import { getErrorMessage } from "@/lib/api/client";
import { formatRupiah } from "@/lib/format";
import { setLastBookingCode } from "@/lib/storage";
import { normalizePhone } from "@/lib/validators/booking";
import type { BarberDto, ServiceDto } from "@linecut/shared";
import styles from "./WalkInPage.module.css";

const EMPTY_SERVICES: ServiceDto[] = [];
const EMPTY_BARBERS: BarberDto[] = [];

export default function WalkInPage() {
  const navigate = useNavigate();

  const servicesQuery = useServices();
  const barbersQuery = useBarbers();
  const summaryQuery = useQueueSummary();
  const mutation = useCreateWalkIn();

  const services = servicesQuery.data ?? EMPTY_SERVICES;
  const barbers = barbersQuery.data ?? EMPTY_BARBERS;

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<WalkInFormValues>({
    resolver: zodResolver(walkInSchema),
    defaultValues: createEmptyWalkInForm(),
    mode: "onTouched",
  });

  const serviceId = watch("serviceId");
  const barberId = watch("barberId");
  const selectedService = services.find((service) => service.id === serviceId) ?? null;

  // Resolve a single option automatically; show the picker only when there is
  // a real choice to make.
  useEffect(() => {
    if (!serviceId && services.length === 1) {
      setValue("serviceId", services[0].id, { shouldValidate: true });
    }
  }, [serviceId, services, setValue]);

  useEffect(() => {
    if (!barberId && barbers.length === 1) {
      setValue("barberId", barbers[0].id, { shouldValidate: true });
    }
  }, [barberId, barbers, setValue]);

  const handleValidSubmit = (values: WalkInFormValues) => {
    mutation.reset();
    mutation.mutate(
      {
        name: values.name,
        phone: normalizePhone(values.phone),
        serviceId: values.serviceId,
        barberId: values.barberId || null,
        notes: values.notes,
      },
      {
        onSuccess: (queue) => {
          setLastBookingCode(queue.queueCode);
          navigate(`/queue/${encodeURIComponent(queue.queueCode)}`, {
            replace: true,
            state: { justCreated: true },
          });
        },
      },
    );
  };

  const catalogError = servicesQuery.isError || barbersQuery.isError;

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader
        eyebrow="Walk-in"
        title="Ambil nomor antrean hari ini"
        description="Kamu sudah di barbershop? Ambil nomor walk-in tanpa perlu akun. Nomor dibuat berurutan setiap hari."
        action={
          <LinkButton to="/queue" variant="secondary">
            Cek antrean
          </LinkButton>
        }
      />

      <div className={styles.grid}>
        <Card className={styles.formCard}>
          <form className={styles.form} onSubmit={handleSubmit(handleValidSubmit)} noValidate>
            <div className={styles.fields}>
              <Input
                label="Nama lengkap"
                placeholder="Contoh: Budi Santoso"
                autoComplete="name"
                hint="Dipakai barber untuk memanggil namamu."
                required
                error={errors.name?.message}
                {...register("name")}
              />
              <Input
                label="Nomor HP"
                type="tel"
                inputMode="tel"
                placeholder="0812 3456 7890"
                autoComplete="tel"
                hint="Dipakai untuk mencocokkan antrean di kasir."
                required
                error={errors.phone?.message}
                {...register("phone")}
              />

              <Select
                label="Layanan"
                placeholder={
                  servicesQuery.isLoading
                    ? "Memuat layanan..."
                    : services.length === 0
                      ? "Belum ada layanan aktif"
                      : "Pilih layanan"
                }
                options={services.map((service) => ({
                  value: service.id,
                  label: `${service.name} - ${service.durationMinutes} menit - ${formatRupiah(
                    service.price,
                  )}`,
                }))}
                required
                error={errors.serviceId?.message}
                {...register("serviceId")}
              />

              <Select
                label="Barber (opsional)"
                options={[
                  { value: "", label: "Tanpa preferensi" },
                  ...barbers.map((barber) => ({
                    value: barber.id,
                    label: barber.specialty
                      ? `${barber.name} - ${barber.specialty}`
                      : barber.name,
                  })),
                ]}
                hint="Kosongkan jika kamu tidak punya preferensi barber."
                error={errors.barberId?.message}
                {...register("barberId")}
              />

              <Textarea
                label="Catatan (opsional)"
                placeholder="Contoh: potong pendek, rapikan samping."
                rows={3}
                error={errors.notes?.message}
                {...register("notes")}
              />
            </div>

            {selectedService ? (
              <p className={styles.selected}>
                Layanan dipilih: <strong>{selectedService.name}</strong> -{" "}
                {selectedService.durationMinutes} menit - {formatRupiah(selectedService.price)}
              </p>
            ) : null}

            {catalogError ? (
              <Alert tone="error" title="Layanan atau barber gagal dimuat">
                Periksa koneksi lalu muat ulang halaman ini.
              </Alert>
            ) : null}

            {mutation.isError ? (
              <Alert tone="error" title="Nomor antrean gagal dibuat">
                {getErrorMessage(mutation.error)}
              </Alert>
            ) : null}

            <Button
              type="submit"
              size="lg"
              isLoading={mutation.isPending}
              disabled={catalogError || services.length === 0}
              fullWidth
            >
              Ambil nomor antrean
            </Button>

            <p className={styles.note}>
              Nomor antrean direset setiap hari dan dipakai bersama dengan booking yang
              sudah check-in. Simpan nomor yang muncul untuk melihat posisi antrean.
            </p>
          </form>
        </Card>

        <aside className={styles.aside}>
          <Card>
            <p className={styles.eyebrow}>Antrean hari ini</p>
            <ul className={styles.list}>
              <li>
                <span>Sedang menunggu</span>
                <strong>
                  {summaryQuery.data
                    ? `${summaryQuery.data.waitingCount} orang`
                    : summaryQuery.isLoading
                      ? "Memuat..."
                      : "-"}
                </strong>
              </li>
              <li>
                <span>Nomor berikutnya</span>
                <strong>{summaryQuery.data?.nextNumber ?? "-"}</strong>
              </li>
              <li>
                <span>Estimasi tunggu</span>
                <strong>
                  {summaryQuery.data
                    ? `${summaryQuery.data.estimatedWaitMinutes} menit`
                    : "-"}
                </strong>
              </li>
            </ul>
            {summaryQuery.isError ? (
              <p className={styles.muted}>Ringkasan antrean sedang tidak tersedia.</p>
            ) : null}
          </Card>

          <Card className={styles.tipCard}>
            <p className={styles.eyebrow}>Cara kerja</p>
            <p className={styles.tip}>
              Nomor walk-in memakai urutan harian yang sama dengan antrean booking, misalnya
              A-001, A-002, dan seterusnya. Datang tepat waktu agar nomormu tidak hangus.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
