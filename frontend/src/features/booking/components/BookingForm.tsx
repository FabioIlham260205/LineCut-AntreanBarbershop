import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { getDefaultVisitDate, getTimeSlotsForDate, todayInJakarta } from "@/lib/date";
import { bookingSchema, createEmptyBookingForm } from "@/lib/validators/booking";
import type { BookingFormValues } from "@/lib/validators/booking";
import styles from "./BookingForm.module.css";

interface BookingFormProps {
  onSubmit: (values: BookingFormValues) => void;
  isSubmitting: boolean;
  formError?: string | null;
}

export function BookingForm({ onSubmit, isSubmitting, formError }: BookingFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors },
  } = useForm<BookingFormValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: createEmptyBookingForm(),
    mode: "onTouched",
  });

  const visitDate = watch("visitDate");
  const slots = useMemo(() => getTimeSlotsForDate(visitDate || getDefaultVisitDate()), [visitDate]);

  useEffect(() => {
    const current = getValues("timeSlot");
    if (current && !slots.includes(current)) {
      setValue("timeSlot", "", { shouldValidate: true });
    }
  }, [slots, getValues, setValue]);

  const minDate = getDefaultVisitDate();
  const maxDate = todayInJakarta(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));

  return (
    <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className={styles.grid}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Budi Santoso"
          autoComplete="name"
          required
          error={errors.customerName?.message}
          {...register("customerName")}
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
        <Input
          label="Tanggal kunjungan"
          type="date"
          min={minDate}
          max={maxDate}
          required
          error={errors.visitDate?.message}
          {...register("visitDate")}
        />
        <Select
          label="Jam kunjungan"
          placeholder={slots.length > 0 ? "Pilih jam" : "Tidak ada slot tersisa"}
          options={slots.map((slot) => ({ value: slot, label: slot }))}
          disabled={slots.length === 0}
          required
          error={errors.timeSlot?.message}
          {...register("timeSlot")}
        />
      </div>

      {formError ? <Alert tone="error" title="Booking gagal">{formError}</Alert> : null}

      <Button type="submit" size="lg" isLoading={isSubmitting} fullWidth>
        Ambil nomor antrean
      </Button>

      <p className={styles.note}>
        Dengan mengambil antrean, kamu setuju datang sesuai slot yang dipilih. Antrean bisa
        dibatalkan selama statusnya masih <strong>menunggu</strong>.
      </p>
    </form>
  );
}
