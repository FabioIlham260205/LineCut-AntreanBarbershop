import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./Badge.module.css";

export type BadgeTone = "neutral" | "gold" | "green" | "red" | "blue";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({ tone = "neutral", className, children, ...rest }: BadgeProps) {
  return (
    <span className={cn(styles.badge, styles[tone], className)} {...rest}>
      {children}
    </span>
  );
}
