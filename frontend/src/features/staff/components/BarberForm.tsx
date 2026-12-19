import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import type { AdminBarber, BarberInput, BarberScheduleEntry } from "@/types/admin";
import { DAY_LABELS, SCHEDULE_DAYS } from "@/types/admin";
import { barberFormSchema } from "../validators";
import type { BarberFormValues } from "../validators";
import styles from "./StaffForm.module.css";

interface BarberFormProps {
  barber?: AdminBarber;
  onSubmit: (values: BarberInput) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  formError?: string | null;
}

function toDefaults(barber?: AdminBarber): BarberFormValues {
  return {
    name: barber?.name ?? "",
    specialty: barber?.specialty ?? "",
    chairNumber: barber?.chairNumber ? String(barber.chairNumber) : "",
    rating: barber ? String(barber.rating) : "0",
    photoUrl: barber?.photoUrl ?? "",
    leaveStart: barber?.leaveStart ?? "",
    leaveEnd: barber?.leaveEnd ?? "",
    isActive: barber?.isActive ?? true,
  };
}

export function BarberForm({
  barber,
  onSubmit,
  onCancel,
  isSubmitting,
  formError,
}: BarberFormProps) {
  const [schedule, setSchedule] = useState<BarberScheduleEntry[]>(barber?.schedule ?? []);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<BarberFormValues>({
    resolver: zodResolver(barberFormSchema),
    defaultValues: toDefaults(barber),
    mode: "onTouched",
  });

  const entryFor = (day: number) => schedule.find((entry) => entry.day === day);

  const toggleDay = (day: number, enabled: boolean) => {
    setSchedule((current) =>
      enabled
        ? [...current.filter((entry) => entry.day !== day), { day, start: "10:00", end: "19:00" }]
        : current.filter((entry) => entry.day !== day),
    );
  };

  const updateTime = (day: number, field: "start" | "end", value: string) => {
    setSchedule((current) =>
      current.map((entry) => (entry.day === day ? { ...entry, [field]: value } : entry)),
    );
  };

  const submit = (values: BarberFormValues) => {
    const invalidRange = schedule.some((entry) => entry.end <= entry.start);

    if (invalidRange) {
      setError("root", {
        message: "Jam selesai harus lebih lambat dari jam mulai pada setiap hari aktif.",
      });
      return;
    }

    onSubmit({
      name: values.name.trim(),
      specialty: values.specialty?.trim() || null,
      chairNumber: values.chairNumber ? Number(values.chairNumber) : null,
      rating: values.rating ? Number(values.rating) : 0,
      photoUrl: values.photoUrl?.trim() || null,
      leaveStart: values.leaveStart || null,
      leaveEnd: values.leaveEnd || null,
      isActive: values.isActive,
      schedule,
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
      <div className={styles.grid}>
        <Input
          label="Nama barber"
          placeholder="Contoh: Dimas Pratama"
          required
          error={errors.name?.message}
          {...register("name")}
        />
        <Input
          label="Spesialisasi"
          placeholder="Contoh: Fade specialist"
          error={errors.specialty?.message}
          {...register("specialty")}
        />
        <Input
          label="Nomor kursi"
          inputMode="numeric"
          placeholder="1"
          hint="Kosongkan jika belum ditentukan."
          error={errors.chairNumber?.message}
          {...register("chairNumber")}
        />
        <Input
          label="Rating"
          inputMode="decimal"
          placeholder="0 – 5"
          error={errors.rating?.message}
          {...register("rating")}
        />
        <Input
          label="URL foto"
          placeholder="https://…"
          hint="Opsional. Gunakan tautan gambar publik."
          error={errors.photoUrl?.message}
          {...register("photoUrl")}
        />
      </div>

      <fieldset className={styles.schedule}>
        <legend className={styles.legend}>Jadwal kerja</legend>
        <p className={styles.scheduleHint}>
          Aktifkan hari kerja lalu atur jam mulai dan selesai. Belum ada hari aktif berarti jadwal
          mengikuti jam operasional barbershop.
        </p>

        {SCHEDULE_DAYS.map((day) => {
          const entry = entryFor(day);

          return (
            <div className={styles.scheduleRow} key={day}>
              <Switch
                label={DAY_LABELS[day]}
                checked={Boolean(entry)}
                onChange={(checked) => toggleDay(day, checked)}
              />
              <div className={styles.timeRange}>
                <input
                  type="time"
                  className={styles.timeInput}
                  value={entry?.start ?? "10:00"}
                  disabled={!entry}
                  aria-label={`Jam mulai ${DAY_LABELS[day]}`}
                  onChange={(event) => updateTime(day, "start", event.target.value)}
                />
                <span aria-hidden="true">–</span>
                <input
                  type="time"
                  className={styles.timeInput}
                  value={entry?.end ?? "19:00"}
                  disabled={!entry}
                  aria-label={`Jam selesai ${DAY_LABELS[day]}`}
                  onChange={(event) => updateTime(day, "end", event.target.value)}
                />
              </div>
            </div>
          );
        })}
      </fieldset>

      <div className={styles.grid}>
        <Input
          label="Cuti mulai"
          type="date"
          error={errors.leaveStart?.message}
          {...register("leaveStart")}
        />
        <Input
          label="Cuti selesai"
          type="date"
          error={errors.leaveEnd?.message}
          {...register("leaveEnd")}
        />
      </div>

      <label className={styles.checkboxRow}>
        <input type="checkbox" {...register("isActive")} />
        <span>Barber aktif dan bisa menerima antrean</span>
      </label>

      {formError ? <Alert tone="error" title="Gagal menyimpan">{formError}</Alert> : null}
      {errors.root?.message ? (
        <Alert tone="error" title="Periksa jadwal">
          {errors.root.message}
        </Alert>
      ) : null}

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {barber ? "Simpan perubahan" : "Tambah barber"}
        </Button>
      </div>
    </form>
  );
}
