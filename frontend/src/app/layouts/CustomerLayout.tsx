import { Suspense } from "react";
import { Outlet, ScrollRestoration } from "react-router-dom";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Spinner } from "@/components/ui/Spinner";
import styles from "./CustomerLayout.module.css";

export function CustomerLayout() {
  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">
        Lompat ke konten utama
      </a>
      <Header />
      <main className={styles.main} id="main-content">
        <Suspense
          fallback={
            <div className={styles.loading}>
              <Spinner size="lg" />
              <p>Memuat halaman…</p>
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <ScrollRestoration />
    </div>
  );
}
