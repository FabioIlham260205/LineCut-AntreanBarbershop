const LAST_BOOKING_KEY = "linecut:lastBookingCode";
const BOOKING_CODES_KEY = "linecut:bookingCodes";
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
