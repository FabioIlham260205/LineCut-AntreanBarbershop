import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createMemoryRouter } from "react-router-dom";
import { routes } from "@/app/routes";
import { ToastProvider } from "@/components/shared/ToastProvider";
import { deniedPathForRole } from "@/lib/auth";

afterEach(cleanup);

function renderRoute(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>,
  );
}

describe("routing customer", () => {
  it("mengarahkan klik notifikasi customer dari sesi admin ke notifikasi admin", () => {
    expect(deniedPathForRole("SUPER_ADMIN", "/my/notifications")).toBe("/admin/notifications");
    expect(deniedPathForRole("ADMIN", "/my/notifications")).toBe("/admin/notifications");
    expect(deniedPathForRole("STAFF", "/my/notifications")).toBe("/admin/notifications");
    expect(deniedPathForRole("SUPER_ADMIN", "/my")).toBe("/super-admin/admins");
  });

  it("menampilkan landing page di route utama", async () => {
    renderRoute("/");
    expect(await screen.findByRole("heading", { name: /potong rapi/i })).toBeInTheDocument();
  });

  it("menampilkan halaman 404 untuk route yang tidak dikenal", async () => {
    renderRoute("/route-tidak-ada");
    expect(await screen.findByRole("heading", { name: /kursi ini tidak ada/i })).toBeInTheDocument();
  });

  it("menampilkan halaman walk-in di route queue/walk-in", async () => {
    renderRoute("/queue/walk-in");
    expect(
      await screen.findByRole(
        "heading",
        { name: /ambil nomor antrean hari ini/i },
        { timeout: 5_000 },
      ),
    ).toBeInTheDocument();
  });
});
