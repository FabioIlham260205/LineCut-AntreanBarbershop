import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { systemSettings } from "@/db/schema";
import { ApiError } from "./errors";

export type BarbershopSettings = {
  name: string;
  address: string;
  phone: string;
  capacityChairs: number;
};

export type OperatingHours = {
  monFri: { open: string; close: string };
  satSun: { open: string; close: string };
};

export type QueueRules = {
  noShowGraceMinutes: number;
  cancellationDeadlineMinutes: number;
  slotGapMinutes: number;
  maxActiveBookingPerPhone: number;
  slotIntervalMinutes: number;
};

export type NotificationSettings = {
  tenMinutes: boolean;
  called: boolean;
  bookingConfirmed: boolean;
  bookingReminderH2: boolean;
  channels: Array<"IN_APP" | "WEB_PUSH" | "WHATSAPP">;
};

export type SettingsMap = {
  barbershop: BarbershopSettings;
  operating_hours: OperatingHours;
  queue_rules: QueueRules;
  notification_settings: NotificationSettings;
};

export const DEFAULT_SETTINGS: SettingsMap = {
  barbershop: {
    name: "LineCut Barbershop — Kemang Raya",
    address: "Jl. Kemang Raya No. 48, Bangka, Jakarta Selatan 12730",
    phone: "(021) 719-4820",
    capacityChairs: 3,
  },
  operating_hours: {
    monFri: { open: "10:00", close: "21:00" },
    satSun: { open: "09:00", close: "22:00" },
  },
  queue_rules: {
    noShowGraceMinutes: 10,
    cancellationDeadlineMinutes: 120,
    slotGapMinutes: 10,
    maxActiveBookingPerPhone: 2,
    slotIntervalMinutes: 30,
  },
  notification_settings: {
    tenMinutes: true,
    called: true,
    bookingConfirmed: true,
    bookingReminderH2: true,
    channels: ["IN_APP", "WEB_PUSH", "WHATSAPP"],
  },
};

export const SETTINGS_KEYS = [
  "barbershop",
  "operating_hours",
  "queue_rules",
  "notification_settings",
] as const;

export type SettingsKey = (typeof SETTINGS_KEYS)[number];

const timeRangeSchema = z.object({
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
});

const barbershopSchema: z.ZodType<BarbershopSettings> = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  phone: z.string().min(1),
  capacityChairs: z.number().int().positive(),
});

const operatingHoursSchema: z.ZodType<OperatingHours> = z.object({
  monFri: timeRangeSchema,
  satSun: timeRangeSchema,
});

const queueRulesSchema: z.ZodType<QueueRules> = z.object({
  noShowGraceMinutes: z.number().int().min(1).max(120),
  cancellationDeadlineMinutes: z.number().int().min(0).max(24 * 60),
  slotGapMinutes: z.number().int().min(0).max(120),
  maxActiveBookingPerPhone: z.number().int().min(1).max(20),
  slotIntervalMinutes: z.number().int().min(5).max(240),
});

const notificationSettingsSchema: z.ZodType<NotificationSettings> = z.object({
  tenMinutes: z.boolean(),
  called: z.boolean(),
  bookingConfirmed: z.boolean(),
  bookingReminderH2: z.boolean(),
  channels: z.array(z.enum(["IN_APP", "WEB_PUSH", "WHATSAPP"])).min(1),
});

export const SETTINGS_SCHEMAS = {
  barbershop: barbershopSchema,
  operating_hours: operatingHoursSchema,
  queue_rules: queueRulesSchema,
  notification_settings: notificationSettingsSchema,
} satisfies Record<SettingsKey, z.ZodType<unknown>>;

export async function getSettings(): Promise<SettingsMap> {
  const rows = await db.select().from(systemSettings);
  const result = { ...DEFAULT_SETTINGS } as SettingsMap;

  for (const row of rows) {
    if (row.key in DEFAULT_SETTINGS) {
      const key = row.key as SettingsKey;
      // Data in the database is validated on write; this merge keeps defaults
      // for keys that have not been seeded yet.
      (result as Record<string, unknown>)[key] = {
        ...((DEFAULT_SETTINGS as Record<string, unknown>)[key] as Record<
          string,
          unknown
        >),
        ...(row.value as Record<string, unknown>),
      };
    }
  }

  return result;
}

export async function getSetting<K extends SettingsKey>(
  key: K,
): Promise<SettingsMap[K]> {
  const row = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, key))
    .limit(1);

  if (!row[0]) return DEFAULT_SETTINGS[key];
  return {
    ...(DEFAULT_SETTINGS[key] as Record<string, unknown>),
    ...(row[0].value as Record<string, unknown>),
  } as SettingsMap[K];
}

export function validateSettingsPatch(
  patch: Record<string, unknown>,
): Partial<SettingsMap> {
  const parsed: Partial<SettingsMap> = {};

  for (const [key, value] of Object.entries(patch)) {
    if (!SETTINGS_KEYS.includes(key as SettingsKey)) {
      throw ApiError.badRequest(`Pengaturan "${key}" tidak dikenal.`);
    }

    const schema = SETTINGS_SCHEMAS[key as SettingsKey];
    const result = schema.safeParse(value);
    if (!result.success) {
      throw ApiError.badRequest(`Pengaturan "${key}" tidak valid.`, result.error.flatten());
    }

    (parsed as Record<string, unknown>)[key] = result.data;
  }

  return parsed;
}
