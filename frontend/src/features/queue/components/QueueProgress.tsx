import { cn } from "@/lib/cn";
import type { QueueStatus as QueueStatusValue } from "@linecut/shared";
import styles from "./QueueProgress.module.css";

const STEPS = [
  { status: "MENUNGGU", label: "Menunggu" },
  { status: "DIPANGGIL", label: "Dipanggil" },
  { status: "DILAYANI", label: "Dilayani" },
  { status: "SELESAI", label: "Selesai" },
] as const;

interface QueueProgressProps {
  status: QueueStatusValue;
}

export function QueueProgress({ status }: QueueProgressProps) {
  if (status === "DIBATALKAN" || status === "NO_SHOW") {
    return (
      <p className={styles.stopped}>
        {status === "DIBATALKAN"
          ? "Antrean ini sudah dibatalkan."
          : "Antrean ini ditandai tidak hadir."}
      </p>
    );
  }

  const activeIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.status === status),
  );

  return (
    <ol className={styles.steps} aria-label="Progres antrean">
      {STEPS.map((step, index) => {
        const state = index < activeIndex ? "done" : index === activeIndex ? "active" : "todo";

        return (
          <li
            key={step.status}
            className={cn(styles.step, styles[state])}
            aria-current={state === "active" ? "step" : undefined}
          >
            <span className={styles.dot}>{index < activeIndex ? "✓" : index + 1}</span>
            <span className={styles.label}>{step.label}</span>
          </li>
        );
      })}
    </ol>
  );
}
