import { ApiError } from "./errors";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 15 * 60_000;
const MAX_ATTEMPTS = 10;

// shortcut: in-memory counter, lost on restart and not shared across backend processes;
// move to a shared store when running more than one instance.
export function assertRateLimit(key: string, limit = MAX_ATTEMPTS): void {
  const now = Date.now();

  if (buckets.size > 1000) {
    for (const [entry, bucket] of buckets) {
      if (bucket.resetAt <= now) buckets.delete(entry);
    }
  }

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  if (bucket.count >= limit) {
    throw ApiError.tooManyRequests();
  }
  bucket.count += 1;
}

export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}
