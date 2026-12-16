import { isRouteErrorResponse, useRouteError } from "react-router-dom";
import { ErrorFallback } from "./ErrorFallback";
import { LinkButton } from "@/components/ui/LinkButton";

export function RouteErrorPage() {
  const error = useRouteError();

  if (isRouteErrorResponse(error)) {
    return (
      <ErrorFallback
        title={error.status === 404 ? "Halaman tidak ditemukan" : "Halaman gagal dimuat"}
        message={
          error.status === 404
            ? "Alamat yang kamu buka tidak tersedia atau sudah dipindahkan."
            : error.statusText || "Terjadi kesalahan saat memuat halaman."
        }
        action={<LinkButton to="/">Kembali ke beranda</LinkButton>}
      />
    );
  }

  const message =
    error instanceof Error ? error.message : "Terjadi kesalahan tak terduga saat memuat halaman.";

  return (
    <ErrorFallback
      message={message}
      action={<LinkButton to="/">Kembali ke beranda</LinkButton>}
    />
  );
}
