import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { Textarea } from "@/components/ui/Textarea";
import type { SettingsMap } from "@/types/settings";
import {
  NOTIFICATION_CHANNEL_OPTIONS,
  settingsFormSchema,
} from "./validators";
import type { SettingsFormValues } from "./validators";
import styles from "./SettingsForm.module.css";

interface SettingsFormProps {
  settings: SettingsMap;
  onSubmit: (values: SettingsMap) => Promise<void>;
  isSubmitting: boolean;
  errorMessage?: string | null;
}

function toDefaults(settings: SettingsMap): SettingsFormValues {
  return {
    barbershop: { ...settings.barbershop },
    operating_hours: {
      monFri: { ...settings.operating_hours.monFri },
      satSun: { ...settings.operating_hours.satSun },
    },
    queue_rules: { ...settings.queue_rules },
    notification_settings: {
      ...settings.notification_settings,
      channels: [...settings.notification_settings.channels],
    },
  };
}

export function SettingsForm({
  settings,
  onSubmit,
  isSubmitting,
  errorMessage,
}: SettingsFormProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: toDefaults(settings),
    mode: "onTouched",
  });

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit(async (values) => {
        try {
          await onSubmit(values as SettingsMap);
          reset(values);
        } catch {
          // The mutation handles the error toast; keep the edited values.
        }
      })}
      noValidate
    >
      <div className={styles.grid}>
        <section className={styles.panel}>
          <header className={styles.panelHeader}>
            <span className={styles.panelIndex} aria-hidden="true">
              01
            </span>
            <div>
              <h2 className={styles.panelTitle}>Informasi cabang</h2>
              <p className={styles.panelLead}>
                Nama, alamat, dan kapasitas ini dipakai di halaman publik serta
                konsol admin.
              </p>
            </div>
          </header>

          <div className={styles.fields}>
            <Input
              label="Nama cabang"
              placeholder="LineCut Barbershop - Kemang Raya"
              required
              error={errors.barbershop?.name?.message}
              {...register("barbershop.name")}
            />
            <Textarea
              label="Alamat"
              rows={2}
              placeholder="Jl. Kemang Raya No. 48, Jakarta Selatan"
              required
              error={errors.barbershop?.address?.message}
              {...register("barbershop.address")}
            />
            <div className={styles.twoColumns}>
              <Input
                label="Nomor telepon"
                placeholder="(021) 719-4820"
                required
                error={errors.barbershop?.phone?.message}
                {...register("barbershop.phone")}
              />
              <Input
                label="Jumlah kursi"
                type="number"
                min={1}
                max={20}
                required
                hint="Jumlah barber yang bisa melayani bersamaan."
                error={errors.barbershop?.capacityChairs?.message}
                {...register("barbershop.capacityChairs", {
                  valueAsNumber: true,
                })}
              />
            </div>
          </div>
        </section>

        <section className={styles.panel}>
          <header className={styles.panelHeader}>
            <span className={styles.panelIndex} aria-hidden="true">
              02
            </span>
            <div>
              <h2 className={styles.panelTitle}>Jam operasional</h2>
              <p className={styles.panelLead}>
                Slot booking dan estimasi antrean mengikuti jam buka ini.
              </p>
            </div>
          </header>

          <div className={styles.fields}>
            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Senin - Jumat</legend>
              <div className={styles.twoColumns}>
                <Input
                  label="Buka"
                  type="time"
                  required
                  error={errors.operating_hours?.monFri?.open?.message}
                  {...register("operating_hours.monFri.open")}
                />
                <Input
                  label="Tutup"
                  type="time"
                  required
                  error={errors.operating_hours?.monFri?.close?.message}
                  {...register("operating_hours.monFri.close")}
                />
              </div>
            </fieldset>

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Sabtu - Minggu</legend>
              <div className={styles.twoColumns}>
                <Input
                  label="Buka"
                  type="time"
                  required
                  error={errors.operating_hours?.satSun?.open?.message}
                  {...register("operating_hours.satSun.open")}
                />
                <Input
                  label="Tutup"
                  type="time"
                  required
                  error={errors.operating_hours?.satSun?.close?.message}
                  {...register("operating_hours.satSun.close")}
                />
              </div>
            </fieldset>
          </div>
        </section>
      </div>

      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <span className={styles.panelIndex} aria-hidden="true">
            03
          </span>
          <div>
            <h2 className={styles.panelTitle}>Aturan antrean</h2>
            <p className={styles.panelLead}>
              Batas waktu dan interval slot yang dipakai backend saat membuat
              serta memanggil antrean.
            </p>
          </div>
        </header>

        <div className={styles.rules}>
          <Input
            label="Batas tunggu panggilan"
            type="number"
            min={1}
            max={120}
            required
            hint="Menit sebelum antrean yang dipanggil ditandai tidak hadir."
            error={errors.queue_rules?.noShowGraceMinutes?.message}
            {...register("queue_rules.noShowGraceMinutes", {
              valueAsNumber: true,
            })}
          />
          <Input
            label="Batas pembatalan"
            type="number"
            min={0}
            max={1440}
            required
            hint="Menit sebelum jadwal, isi 0 untuk membolehkan kapan saja."
            error={errors.queue_rules?.cancellationDeadlineMinutes?.message}
            {...register("queue_rules.cancellationDeadlineMinutes", {
              valueAsNumber: true,
            })}
          />
          <Input
            label="Jeda antar slot"
            type="number"
            min={0}
            max={120}
            required
            hint="Menit jeda untuk bersih-bersih kursi."
            error={errors.queue_rules?.slotGapMinutes?.message}
            {...register("queue_rules.slotGapMinutes", {
              valueAsNumber: true,
            })}
          />
          <Input
            label="Maksimal booking aktif"
            type="number"
            min={1}
            max={20}
            required
            hint="Per nomor telepon pelanggan."
            error={errors.queue_rules?.maxActiveBookingPerPhone?.message}
            {...register("queue_rules.maxActiveBookingPerPhone", {
              valueAsNumber: true,
            })}
          />
          <Input
            label="Interval slot"
            type="number"
            min={5}
            max={240}
            required
            hint="Jarak antar pilihan jam booking."
            error={errors.queue_rules?.slotIntervalMinutes?.message}
            {...register("queue_rules.slotIntervalMinutes", {
              valueAsNumber: true,
            })}
          />
        </div>
      </section>

      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <span className={styles.panelIndex} aria-hidden="true">
            04
          </span>
          <div>
            <h2 className={styles.panelTitle}>Notifikasi</h2>
            <p className={styles.panelLead}>
              Pilih momen dan kanal pengiriman notifikasi otomatis ke pelanggan.
            </p>
          </div>
        </header>

        <div className={styles.notificationGrid}>
          <div className={styles.switchList}>
            <h3 className={styles.subheading}>Momen pengiriman</h3>
            <Controller
              control={control}
              name="notification_settings.tenMinutes"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onChange={field.onChange}
                  label="10 menit sebelum giliran"
                  description="Ingatkan pelanggan saat antreannya mendekat."
                />
              )}
            />
            <Controller
              control={control}
              name="notification_settings.called"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onChange={field.onChange}
                  label="Giliran dipanggil"
                  description="Kirim notifikasi saat barber memanggil antrean."
                />
              )}
            />
            <Controller
              control={control}
              name="notification_settings.bookingConfirmed"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onChange={field.onChange}
                  label="Booking dikonfirmasi"
                  description="Konfirmasi otomatis setelah booking dibuat."
                />
              )}
            />
            <Controller
              control={control}
              name="notification_settings.bookingReminderH2"
              render={({ field }) => (
                <Switch
                  checked={field.value}
                  onChange={field.onChange}
                  label="Pengingat H-2"
                  description="Pengingat dua jam sebelum jadwal booking."
                />
              )}
            />
          </div>

          <div className={styles.switchList}>
            <h3 className={styles.subheading}>Kanal pengiriman</h3>
            <Controller
              control={control}
              name="notification_settings.channels"
              render={({ field, fieldState }) => (
                <div className={styles.channels}>
                  {NOTIFICATION_CHANNEL_OPTIONS.map((channel) => (
                    <Switch
                      key={channel.value}
                      checked={field.value.includes(channel.value)}
                      onChange={(checked) =>
                        field.onChange(
                          checked
                            ? [...field.value, channel.value]
                            : field.value.filter(
                                (value) => value !== channel.value,
                              ),
                        )
                      }
                      label={channel.label}
                      description={channel.description}
                    />
                  ))}
                  {fieldState.error ? (
                    <p className={styles.channelError} role="alert">
                      {fieldState.error.message}
                    </p>
                  ) : null}
                </div>
              )}
            />
          </div>
        </div>
      </section>

      {errorMessage ? (
        <Alert tone="error" title="Gagal menyimpan pengaturan">
          <p>{errorMessage}</p>
        </Alert>
      ) : null}

      <footer className={styles.actions}>
        <p className={styles.dirtyHint}>
          {isDirty
            ? "Ada perubahan yang belum disimpan."
            : "Semua perubahan sudah tersimpan."}
        </p>
        <div className={styles.actionButtons}>
          <Button
            type="button"
            variant="ghost"
            onClick={() => reset(toDefaults(settings))}
            disabled={isSubmitting || !isDirty}
          >
            Batalkan perubahan
          </Button>
          <Button type="submit" isLoading={isSubmitting} disabled={!isDirty}>
            Simpan pengaturan
          </Button>
        </div>
      </footer>
    </form>
  );
}
