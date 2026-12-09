/**
 * Client-relative API paths. The axios client uses `/api` as baseURL, so
 * these paths intentionally do not include the `/api` prefix.
 */
export const endpoints = {
  guestBooking: "/bookings/guest",
  booking: (code: string) => `/bookings/${encodeURIComponent(code)}`,
  cancelBooking: (code: string) => `/bookings/${encodeURIComponent(code)}/cancel`,
  queueTrack: (code: string) => `/queues/track/${encodeURIComponent(code)}`,
  queueLive: "/queues/live",
  services: "/services",
  barbers: "/barbers",
  slots: "/slots",
} as const;

export type Endpoints = typeof endpoints;
