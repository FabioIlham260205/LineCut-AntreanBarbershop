import type { ReactNode } from "react";

export const metadata = {
  title: "LineCut API",
  description: "REST API LineCut Barbershop",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
