const LAST_BOOKING_KEY = "linecut:lastBookingCode";
const BOOKING_CODES_KEY = "linecut:bookingCodes";
const TRACKING_CODES_KEY = "linecut:trackingCodes";
const MAX_SAVED_CODES = 10;

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function getLastBookingCode(): string | null {
  return getStorage()?.getItem(LAST_BOOKING_KEY) ?? null;
}

export function setLastBookingCode(code: string): void {
  const storage = getStorage();
  if (!storage) return;

  storage.setItem(LAST_BOOKING_KEY, code);

  const saved = getSavedBookingCodes().filter((item) => item !== code);
  storage.setItem(BOOKING_CODES_KEY, JSON.stringify([code, ...saved].slice(0, MAX_SAVED_CODES)));
}

export function clearLastBookingCode(): void {
  getStorage()?.removeItem(LAST_BOOKING_KEY);
}

/**
 * The tracking code is the guest credential for viewing and cancelling a
 * booking. It is returned only once, when the booking is created, so it must
 * be stored client-side per booking code.
 */
export function setBookingTrackingCode(code: string, trackingCode: string): void {
  const storage = getStorage();
  if (!storage) return;

  const map = getTrackingCodes();
  map[code] = trackingCode;
  storage.setItem(TRACKING_CODES_KEY, JSON.stringify(map));
}

export function getBookingTrackingCode(code: string): string | null {
  return getTrackingCodes()[code] ?? null;
}

function getTrackingCodes(): Record<string, string> {
  const raw = getStorage()?.getItem(TRACKING_CODES_KEY);
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed as Record<string, unknown>).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    );
  } catch {
    return {};
  }
}

export function getSavedBookingCodes(): string[] {
  const raw = getStorage()?.getItem(BOOKING_CODES_KEY);
  if (!raw) return [];

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}
