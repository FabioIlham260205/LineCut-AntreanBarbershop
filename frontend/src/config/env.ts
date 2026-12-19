const DEFAULT_POLL_INTERVAL = 15_000;

function parsePositiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || "/api",
  useMock: import.meta.env.VITE_USE_MOCK === "true",
  queuePollInterval: parsePositiveNumber(
    import.meta.env.VITE_QUEUE_POLL_INTERVAL,
    DEFAULT_POLL_INTERVAL,
  ),
} as const;
