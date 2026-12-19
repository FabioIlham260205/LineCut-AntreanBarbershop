import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import styles from "./ErrorFallback.module.css";

interface ErrorFallbackProps {
  title?: string;
  message?: string;
  action?: ReactNode;
}

export function ErrorFallback({
  title = "Ada yang tidak berjalan lancar",
  message = "Terjadi kesalahan tak terduga. Coba muat ulang halaman ini.",
  action,
}: ErrorFallbackProps) {
  return (
    <section className={styles.wrap}>
      <div className={styles.card}>
        <p className={styles.mark}>LineCut</p>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.message}>{message}</p>
        <div className={styles.action}>
          {action ?? (
            <Button onClick={() => window.location.reload()}>Muat ulang halaman</Button>
          )}
        </div>
      </div>
    </section>
  );
}
