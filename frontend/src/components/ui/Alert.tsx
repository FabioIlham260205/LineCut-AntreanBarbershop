import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import styles from "./Alert.module.css";

type AlertTone = "info" | "success" | "warning" | "error";

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

export function Alert({ tone = "info", title, children, className }: AlertProps) {
  return (
    <div
      className={cn(styles.alert, styles[tone], className)}
      role={tone === "error" ? "alert" : "status"}
    >
      {title ? <p className={styles.title}>{title}</p> : null}
      <div className={styles.content}>{children}</div>
    </div>
  );
}
