import { lazy } from "react";

export const LandingPage = lazy(() => import("@/features/landing/LandingPage"));
export const BookingPage = lazy(() => import("@/features/booking/BookingPage"));
export const BookingDetailPage = lazy(() => import("@/features/booking/BookingDetailPage"));
export const QueuePage = lazy(() => import("@/features/queue/QueuePage"));
export const CustomerDashboard = lazy(
  () => import("@/features/dashboard/customer/CustomerDashboard"),
);
