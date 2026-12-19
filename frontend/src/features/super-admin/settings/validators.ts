import { z } from "zod";
import type { NotificationChannel } from "@/types/notification";

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function timeField(label: string) {
  return z
    .string()
    .trim()
    .regex(TIME_PATTERN, `${label} harus memakai format HH:MM.`);
}

function timeRange(label: string) {
  return z
    .object({
      open: timeField(`Jam buka ${label}`),
      close: timeField(`Jam tutup ${label}`),
    })
    .refine((value) => value.open < value.close, {
      path: ["close"],
      message: "Jam tutup harus lebih lambat dari jam buka.",
    });
}

function integerField(
  label: string,
  min: number,
  max: number,
) {
  return z
    .number({ error: `${label} wajib berupa angka.` })
    .int(`${label} harus berupa bilangan bulat.`)
    .min(min, `${label} minimal ${min}.`)
    .max(max, `${label} maksimal ${max}.`);
}

const channelSchema = z.enum(["IN_APP", "WEB_PUSH", "WHATSAPP"]);

export const settingsFormSchema = z.object({
  barbershop: z.object({
    name: z
      .string()
      .trim()
      .min(1, "Nama barbershop wajib diisi.")
      .max(100, "Nama barbershop maksimal 100 karakter."),
    address: z
      .string()
      .trim()
      .min(5, "Alamat minimal 5 karakter.")
      .max(200, "Alamat maksimal 200 karakter."),
    phone: z
      .string()
      .trim()
      .min(5, "Nomor telepon minimal 5 karakter.")
      .max(30, "Nomor telepon maksimal 30 karakter."),
    capacityChairs: integerField("Jumlah kursi", 1, 20),
  }),
  operating_hours: z.object({
    monFri: timeRange("Senin-Jumat"),
    satSun: timeRange("Sabtu-Minggu"),
  }),
  queue_rules: z.object({
    noShowGraceMinutes: integerField("Batas tunggu", 1, 120),
    cancellationDeadlineMinutes: integerField("Batas pembatalan", 0, 1440),
    slotGapMinutes: integerField("Jeda slot", 0, 120),
    maxActiveBookingPerPhone: integerField("Maksimal booking aktif", 1, 20),
    slotIntervalMinutes: integerField("Interval slot", 5, 240),
  }),
  notification_settings: z.object({
    tenMinutes: z.boolean(),
    called: z.boolean(),
    bookingConfirmed: z.boolean(),
    bookingReminderH2: z.boolean(),
    channels: z
      .array(channelSchema)
      .min(1, "Pilih minimal satu kanal notifikasi."),
  }),
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export const NOTIFICATION_CHANNEL_OPTIONS: Array<{
  value: NotificationChannel;
  label: string;
  description: string;
}> = [
  {
    value: "IN_APP",
    label: "In-app",
    description: "Tampil di halaman notifikasi pelanggan.",
  },
  {
    value: "WEB_PUSH",
    label: "Web push",
    description: "Kirim lewat izin push browser pelanggan.",
  },
  {
    value: "WHATSAPP",
    label: "WhatsApp",
    description: "Kirim pesan ke nomor WhatsApp pelanggan.",
  },
];
