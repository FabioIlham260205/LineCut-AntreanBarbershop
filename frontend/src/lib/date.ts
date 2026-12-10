const JAKARTA_TIME_ZONE = "Asia/Jakarta";
export const OPENING_MINUTES = 9 * 60;
export const CLOSING_MINUTES = 20 * 60;
export const SLOT_STEP_MINUTES = 30;

function getJakartaParts(date: Date): Record<string, string> {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: JAKARTA_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);

  return Object.fromEntries(parts.map((part) => [part.type, part.value]));
}

export function todayInJakarta(now: Date = new Date()): string {
  const parts = getJakartaParts(now);
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function jakartaMinutesNow(now: Date = new Date()): number {
  const parts = getJakartaParts(now);
  return Number(parts.hour) * 60 + Number(parts.minute);
}

export function isPastDate(isoDate: string, now: Date = new Date()): boolean {
  return isoDate < todayInJakarta(now);
}

export function formatDateId(isoDate: string): string {
  if (!isoDate) return "-";

  const date = new Date(`${isoDate}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShortDateId(isoDate: string): string {
  if (!isoDate) return "-";

  const date = new Date(`${isoDate}T00:00:00+07:00`);
  if (Number.isNaN(date.getTime())) return isoDate;

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatClockId(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatDateTimeId(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return "-";

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: JAKARTA_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export function formatTimeSlot(timeSlot: string): string {
  return timeSlot.replace(".", ":");
}

export function formatWait(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return "Sekarang";

  if (minutes < 60) return `± ${Math.round(minutes)} menit`;

  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return rest === 0 ? `± ${hours} jam` : `± ${hours} jam ${rest} menit`;
}

function toTimeLabel(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function getTimeSlotsForDate(isoDate: string, now: Date = new Date()): string[] {
  const isToday = isoDate === todayInJakarta(now);
  const nowMinutes = jakartaMinutesNow(now);
  const slots: string[] = [];

  for (let minutes = OPENING_MINUTES; minutes < CLOSING_MINUTES; minutes += SLOT_STEP_MINUTES) {
    if (isToday && minutes <= nowMinutes + SLOT_STEP_MINUTES) continue;
    slots.push(toTimeLabel(minutes));
  }

  return slots;
}

export function getDefaultVisitDate(now: Date = new Date()): string {
  const today = todayInJakarta(now);
  const slots = getTimeSlotsForDate(today, now);
  if (slots.length > 0) return today;

  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  return todayInJakarta(tomorrow);
}
