import { useId } from "react";
import { cn } from "@/lib/cn";
import styles from "./Switch.module.css";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  id,
  className,
}: SwitchProps) {
  const generatedId = useId();
  const switchId = id ?? `switch-${generatedId}`;
  const descriptionId = description ? `${switchId}-description` : undefined;

  return (
    <div className={cn(styles.field, className)}>
      <button
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descriptionId}
        className={cn(styles.track, checked && styles.checked)}
        onClick={() => onChange(!checked)}
        disabled={disabled}
      >
        <span className={styles.thumb} aria-hidden="true" />
      </button>
      <div className={styles.copy}>
        <label className={styles.label} htmlFor={switchId}>
          {label}
        </label>
        {description ? (
          <p className={styles.description} id={descriptionId}>
            {description}
          </p>
        ) : null}
      </div>
    </div>
  );
}
