import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/cn";
import styles from "./Button.module.css";
import type { ButtonSize, ButtonVariant } from "./Button";

interface LinkButtonProps {
  to: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function LinkButton({
  to,
  children,
  variant = "primary",
  size = "md",
  fullWidth = false,
  className,
}: LinkButtonProps) {
  return (
    <Link
      to={to}
      className={cn(
        styles.button,
        styles[variant],
        styles[size],
        fullWidth && styles.fullWidth,
        className,
      )}
    >
      <span>{children}</span>
    </Link>
  );
}
