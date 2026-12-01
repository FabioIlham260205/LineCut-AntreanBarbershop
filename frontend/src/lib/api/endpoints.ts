export const endpoints = {
  bookings: "/bookings",
  booking: (code: string) => `/bookings/${encodeURIComponent(code)}`,
  cancelBooking: (code: string) => `/bookings/${encodeURIComponent(code)}/cancel`,
  queue: (code: string) => `/queue/${encodeURIComponent(code)}`,
  queueToday: "/queue/today",
} as const;
