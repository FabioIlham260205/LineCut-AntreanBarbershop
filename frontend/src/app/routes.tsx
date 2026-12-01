import type { RouteObject } from "react-router-dom";
import { CustomerLayout } from "@/app/layouts/CustomerLayout";
import {
  BookingDetailPage,
  BookingPage,
  CustomerDashboard,
  LandingPage,
  QueuePage,
} from "@/app/lazy-pages";
import { NotFoundPage } from "@/components/shared/NotFoundPage";
import { RouteErrorPage } from "@/components/shared/RouteErrorPage";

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
      { path: "queue/:code", element: <QueuePage /> },
      { path: "my", element: <CustomerDashboard /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
];
