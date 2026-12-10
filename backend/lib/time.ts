export const JAKARTA_TIME_ZONE = "Asia/Jakarta";
export const JAKARTA_OFFSET = "+07:00";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: JAKARTA_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const dateTimeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TIME_ZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  timeZone: JAKARTA_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** Returns YYYY-MM-DD for the given instant in Asia/Jakarta. */
export function jakartaDateString(date: Date = new Date()): string {
  return dateFormatter.format(date);
}

export function todayJakarta(): string {
  return jakartaDateString(new Date());
}

/** Builds a UTC instant from a Jakarta date (YYYY-MM-DD) and HH:mm time. */
export function jakartaDateTime(date: string, time: string): Date {
  const normalized = time.length === 5 ? `${time}:00` : time;
  return new Date(`${date}T${normalized}${JAKARTA_OFFSET}`);
}

/** 0 = Sunday, 6 = Saturday in Asia/Jakarta. */
export function jakartaDayOfWeek(date: string): number {
  return new Date(`${date}T12:00:00${JAKARTA_OFFSET}`).getUTCDay();
}

export function jakartaDayRange(date: string): { start: Date; end: Date } {
  const start = jakartaDateTime(date, "00:00");
  const end = jakartaDateTime(addDays(date, 1), "00:00");
  return { start, end };
}

export function jakartaRange(from: string, to: string): { start: Date; end: Date } {
  return { start: jakartaDateTime(from, "00:00"), end: jakartaDateTime(addDays(to, 1), "00:00") };
}

export function addDays(date: string, days: number): string {
  const base = new Date(`${date}T12:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function diffMinutes(start: Date, end: Date): number {
  return Math.round((end.getTime() - start.getTime()) / 60_000);
}

export function parseTimeToMinutes(time: string): number {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

export function minutesToTime(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function dateTimeToMinutes(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: JAKARTA_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

export function formatJakartaDateTime(date: Date): string {
  return dateTimeFormatter.format(date);
}

export function formatJakartaTime(date: Date): string {
  return timeFormatter.format(date);
}

export function isPast(date: Date): boolean {
  return date.getTime() < Date.now();
}

export function minutesUntil(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / 60_000);
}
