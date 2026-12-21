/**
 * Client-relative API paths. The axios client uses `/api` as baseURL, so
 * these paths intentionally do not include the `/api` prefix.
 */
export const endpoints = {
  // Public catalog & guest flow
  guestBooking: "/bookings/guest",
  booking: (code: string) => `/bookings/${encodeURIComponent(code)}`,
  cancelBooking: (code: string) => `/bookings/${encodeURIComponent(code)}/cancel`,
  queueTrack: (code: string) => `/queues/track/${encodeURIComponent(code)}`,
  queueLive: "/queues/live",
  walkIn: "/queues/walk-in",
  services: "/services",
  barbers: "/barbers",
  barbershop: "/barbershop",
  slots: "/slots",

  // Auth
  auth: {
    adminLogin: "/auth/admin/login",
    customerLogin: "/auth/customer/login",
    customerRegister: "/auth/customer/register",
    customerForgotPassword: "/auth/customer/forgot-password",
    customerResetPassword: "/auth/customer/reset-password",
    me: "/auth/me",
    logout: "/auth/logout",
  },

  // Push notifications (customer)
  push: {
    key: "/notifications/push/key",
    subscribe: "/notifications/push/subscribe",
  },

  // Customer area (v1.1)
  customer: {
    dashboard: "/customer/dashboard",
    profile: "/customer/profile",
    history: "/history",
    notifications: "/notifications",
    readNotification: (id: string) => `/notifications/${encodeURIComponent(id)}/read`,
  },

  // Admin console
  admin: {
    dashboard: "/admin/dashboard",
    queues: "/admin/queues",
    queue: (id: string) => `/admin/queues/${encodeURIComponent(id)}`,
    queueAction: (id: string, action: string) =>
      `/admin/queues/${encodeURIComponent(id)}/${encodeURIComponent(action)}`,
    bookings: "/admin/bookings",
    booking: (code: string) => `/admin/bookings/${encodeURIComponent(code)}`,
    bookingAction: (code: string, action: string) =>
      `/admin/bookings/${encodeURIComponent(code)}/${encodeURIComponent(action)}`,
    customers: "/admin/customers",
    customer: (id: string) => `/admin/customers/${encodeURIComponent(id)}`,
    barbers: "/admin/barbers",
    barber: (id: string) => `/admin/barbers/${encodeURIComponent(id)}`,
    staff: "/admin/staff",
    staffMember: (id: string) => `/admin/staff/${encodeURIComponent(id)}`,
    notifications: "/admin/notifications",
    resendNotification: (id: string) =>
      `/admin/notifications/${encodeURIComponent(id)}/resend`,
    reports: "/admin/reports",
    reportsExport: "/admin/reports/export",
  },

  // Super admin console
  superAdmin: {
    dashboard: "/super-admin/dashboard",
    admins: "/super-admin/admins",
    admin: (id: string) => `/super-admin/admins/${encodeURIComponent(id)}`,
    adminStatus: (id: string) =>
      `/super-admin/admins/${encodeURIComponent(id)}/status`,
    monitoring: "/super-admin/monitoring",
    reports: "/super-admin/reports",
    settings: "/super-admin/settings",
  },
} as const;

export type Endpoints = typeof endpoints;
