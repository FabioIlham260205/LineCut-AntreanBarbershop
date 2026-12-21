export type NotificationSettingChannel = "IN_APP" | "WEB_PUSH";

export interface BarbershopSettings {
  name: string;
  address: string;
  phone: string;
  capacityChairs: number;
}

export interface TimeRange {
  open: string;
  close: string;
}

export interface OperatingHours {
  monFri: TimeRange;
  satSun: TimeRange;
}

export interface QueueRules {
  noShowGraceMinutes: number;
  cancellationDeadlineMinutes: number;
  slotGapMinutes: number;
  maxActiveBookingPerPhone: number;
  slotIntervalMinutes: number;
}

export interface NotificationSettings {
  tenMinutes: boolean;
  called: boolean;
  bookingConfirmed: boolean;
  bookingReminderH2: boolean;
  channels: NotificationSettingChannel[];
}

export interface SettingsMap {
  barbershop: BarbershopSettings;
  operating_hours: OperatingHours;
  queue_rules: QueueRules;
  notification_settings: NotificationSettings;
}

export interface BarbershopPublic {
  barbershop: BarbershopSettings;
  operatingHours: OperatingHours;
  timezone: string;
}
