import { cn } from "@/lib/cn";
import styles from "./Tabs.module.css";

export interface TabItem {
  value: string;
  label: string;
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  className?: string;
}

export function Tabs({ items, value, onChange, ariaLabel, className }: TabsProps) {
  return (
    <div
      className={cn(styles.tabs, className)}
      role="tablist"
      aria-label={ariaLabel ?? "Tab halaman"}
    >
      {items.map((item) => {
        const active = item.value === value;

        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(styles.tab, active && styles.active)}
            onClick={() => onChange(item.value)}
          >
            <span>{item.label}</span>
            {typeof item.count === "number" ? (
              <span className={cn(styles.count, active && styles.countActive)}>
                {item.count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
