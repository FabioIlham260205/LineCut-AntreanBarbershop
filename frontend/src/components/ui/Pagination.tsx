import { cn } from "@/lib/cn";
import styles from "./Pagination.module.css";

interface PaginationProps {
  page: number;
  totalPages: number;
  total?: number;
  pageSize?: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}

type PageItem = number | "ellipsis";

function buildPages(page: number, totalPages: number): PageItem[] {
  if (totalPages <= 1) return [1];

  const windowSize = 5;
  const start = Math.max(1, Math.min(page - 2, totalPages - windowSize + 1));
  const end = Math.min(totalPages, start + windowSize - 1);
  const items: PageItem[] = [];

  if (start > 1) {
    items.push(1);
    if (start > 2) items.push("ellipsis");
  }

  for (let current = start; current <= end; current += 1) {
    items.push(current);
  }

  if (end < totalPages) {
    if (end < totalPages - 1) items.push("ellipsis");
    items.push(totalPages);
  }

  return items;
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange,
  disabled = false,
  className,
}: PaginationProps) {
  const pages = buildPages(page, totalPages);
  const firstRow = total && pageSize ? (page - 1) * pageSize + 1 : null;
  const lastRow = total && pageSize ? Math.min(total, page * pageSize) : null;

  return (
    <nav className={cn(styles.pagination, className)} aria-label="Navigasi halaman">
      <p className={styles.summary}>
        {firstRow && lastRow
          ? `Menampilkan ${firstRow}–${lastRow} dari ${total} data`
          : `Halaman ${page} dari ${Math.max(1, totalPages)}`}
      </p>

      {totalPages > 1 ? (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.step}
            onClick={() => onChange(page - 1)}
            disabled={disabled || page <= 1}
          >
            Sebelumnya
          </button>

          <div className={styles.pages}>
            {pages.map((item, index) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className={styles.ellipsis}>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={cn(styles.page, item === page && styles.active)}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onChange(item)}
                  disabled={disabled}
                >
                  {item}
                </button>
              ),
            )}
          </div>

          <button
            type="button"
            className={styles.step}
            onClick={() => onChange(page + 1)}
            disabled={disabled || page >= totalPages}
          >
            Berikutnya
          </button>
        </div>
      ) : null}
    </nav>
  );
}
