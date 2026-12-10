import { useId } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import styles from "./SearchInput.module.css";

interface SearchInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function SearchInput({
  label,
  value,
  onChange,
  id,
  className,
  placeholder = "Cari…",
  ...rest
}: SearchInputProps) {
  const generatedId = useId();
  const inputId = id ?? `search-${generatedId}`;

  return (
    <div className={cn(styles.field, className)}>
      <label className="visually-hidden" htmlFor={inputId}>
        {label}
      </label>
      <span className={styles.icon} aria-hidden="true">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="7" />
          <path d="m16.5 16.5 4 4" strokeLinecap="round" />
        </svg>
      </span>
      <input
        id={inputId}
        type="search"
        className={styles.control}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        {...rest}
      />
      {value ? (
        <button
          type="button"
          className={styles.clear}
          onClick={() => onChange("")}
          aria-label="Bersihkan pencarian"
        >
          ×
        </button>
      ) : null}
    </div>
  );
}
