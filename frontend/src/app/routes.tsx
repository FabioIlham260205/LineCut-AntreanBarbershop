import type { RouteObject } from "react-router-dom";
import { Navigate } from "react-router-dom";
import { AdminLayout } from "@/app/layouts/AdminLayout";
import { CustomerLayout } from "@/app/layouts/CustomerLayout";
import {
  AdminAccountsPage,
  AdminBookingDetailPage,
  AdminBookingsPage,
  AdminCustomerDetailPage,
  AdminCustomersPage,
  AdminDetailPage,
  AdminLoginPage,
  AdminNotificationsPage,
  AdminQueueDetailPage,
  AdminQueuesPage,
  BarberStaffPage,
  BookingDetailPage,
  BookingPage,
  CustomerDashboard,
  CustomerLoginPage,
  CustomerNotificationsPage,
  CustomerRegisterPage,
  ForgotPasswordPage,
  LandingPage,
  QueuePage,
  ResetPasswordPage,
  SettingsPage,
  WalkInPage,
} from "@/app/lazy-pages";
import { NotFoundPage } from "@/components/shared/NotFoundPage";
import { RouteErrorPage } from "@/components/shared/RouteErrorPage";
import { RequireRole } from "@/lib/auth";

export const routes: RouteObject[] = [
  {
    path: "/",
    element: <CustomerLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: "booking", element: <BookingPage /> },
      { path: "booking/:code", element: <BookingDetailPage /> },
      { path: "queue", element: <QueuePage /> },
      { path: "queue/walk-in", element: <WalkInPage /> },
      { path: "queue/:code", element: <QueuePage /> },
      { path: "login", element: <CustomerLoginPage /> },
      { path: "register", element: <CustomerRegisterPage /> },
      { path: "forgot-password", element: <ForgotPasswordPage /> },
      { path: "reset-password", element: <ResetPasswordPage /> },
      {
        element: <RequireRole roles={["CUSTOMER"]} loginPath="/login" />,
        children: [
          { path: "my", element: <CustomerDashboard /> },
          { path: "my/notifications", element: <CustomerNotificationsPage /> },
        ],
      },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
  {
    path: "/admin/login",
    element: <AdminLoginPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/admin",
    element: <RequireRole roles={["ADMIN", "STAFF", "SUPER_ADMIN"]} />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          // TODO(Fabio): ganti dengan dashboard admin saat halamannya tersedia.
          { index: true, element: <Navigate to="/admin/barbers" replace /> },
          { path: "queue", element: <AdminQueuesPage /> },
          { path: "queue/:id", element: <AdminQueueDetailPage /> },
          { path: "bookings", element: <AdminBookingsPage /> },
          { path: "bookings/:code", element: <AdminBookingDetailPage /> },
          { path: "customers", element: <AdminCustomersPage /> },
          { path: "customers/:id", element: <AdminCustomerDetailPage /> },
          { path: "barbers", element: <BarberStaffPage /> },
          { path: "notifications", element: <AdminNotificationsPage /> },
        ],
      },
    ],
  },
  {
    path: "/super-admin",
    element: <RequireRole roles={["SUPER_ADMIN"]} />,
    errorElement: <RouteErrorPage />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          // TODO(Fabio): ganti dengan dashboard super admin saat tersedia.
          { index: true, element: <Navigate to="/super-admin/admins" replace /> },
          { path: "admins", element: <AdminAccountsPage /> },
          { path: "admins/:id", element: <AdminDetailPage /> },
          { path: "settings", element: <SettingsPage /> },
        ],
      },
    ],
  },
];
