import { lazy } from "react";

export const LandingPage = lazy(() => import("@/features/landing/LandingPage"));
export const BookingPage = lazy(() => import("@/features/booking/BookingPage"));
export const BookingDetailPage = lazy(() => import("@/features/booking/BookingDetailPage"));
export const QueuePage = lazy(() => import("@/features/queue/QueuePage"));
export const WalkInPage = lazy(() => import("@/features/queue/WalkInPage"));
export const CustomerDashboard = lazy(
  () => import("@/features/dashboard/customer/CustomerDashboard"),
);
export const AdminDashboardPage = lazy(
  () => import("@/features/dashboard/admin/AdminDashboardPage"),
);

export const AdminLoginPage = lazy(() => import("@/features/auth/admin/AdminLoginPage"));
export const CustomerLoginPage = lazy(() => import("@/features/auth/customer/CustomerLoginPage"));
export const CustomerRegisterPage = lazy(() => import("@/features/auth/customer/CustomerRegisterPage"));
export const ForgotPasswordPage = lazy(() => import("@/features/auth/customer/ForgotPasswordPage"));
export const ResetPasswordPage = lazy(() => import("@/features/auth/customer/ResetPasswordPage"));
export const BarberStaffPage = lazy(() => import("@/features/staff/BarberStaffPage"));
export const AdminNotificationsPage = lazy(
  () => import("@/features/notifications/admin/AdminNotificationsPage"),
);
export const CustomerNotificationsPage = lazy(
  () => import("@/features/notifications/customer/CustomerNotificationsPage"),
);
export const AdminAccountsPage = lazy(
  () => import("@/features/super-admin/admins/AdminAccountsPage"),
);
export const AdminDetailPage = lazy(
  () => import("@/features/super-admin/admins/AdminDetailPage"),
);
export const SuperAdminDashboardPage = lazy(
  () => import("@/features/super-admin/dashboard/SuperAdminDashboardPage"),
);
export const MonitoringPage = lazy(
  () => import("@/features/super-admin/monitoring/MonitoringPage"),
);
export const SettingsPage = lazy(
  () => import("@/features/super-admin/settings/SettingsPage"),
);

export const AdminBookingsPage = lazy(
  () => import("@/features/booking/admin/AdminBookingsPage"),
);
export const AdminBookingDetailPage = lazy(
  () => import("@/features/booking/admin/AdminBookingDetailPage"),
);
export const AdminQueuesPage = lazy(
  () => import("@/features/queue/admin/AdminQueuesPage"),
);
export const AdminQueueDetailPage = lazy(
  () => import("@/features/queue/admin/AdminQueueDetailPage"),
);
export const AdminCustomersPage = lazy(
  () => import("@/features/customers/admin/AdminCustomersPage"),
);
export const AdminCustomerDetailPage = lazy(
  () => import("@/features/customers/admin/AdminCustomerDetailPage"),
);
export const ReportsPage = lazy(() => import("@/features/reports/ReportsPage"));
