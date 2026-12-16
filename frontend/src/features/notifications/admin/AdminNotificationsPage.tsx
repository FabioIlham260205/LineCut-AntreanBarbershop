import { useDeferredValue, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth";
import { formatDateTimeId } from "@/lib/date";
import type {
  AdminNotificationRow,
  NotificationStatus,
} from "@/types/notification";
import {
  NOTIFICATION_CHANNEL_LABELS,
  NOTIFICATION_STATUS_LABELS,
  NOTIFICATION_TYPE_LABELS,
} from "@/types/notification";
import { useAdminNotifications } from "../hooks/useNotifications";
import { useResendNotification } from "../hooks/useNotifications";
import styles from "./AdminNotificationsPage.module.css";

const PAGE_SIZE = 10;

type StatusFilter = "ALL" | NotificationStatus;

const STATUS_TABS = [
  { value: "ALL", label: "Semua" },
  { value: "TERKIRIM", label: "Terkirim" },
  { value: "TERJADWAL", label: "Terjadwal" },
  { value: "GAGAL", label: "Gagal" },
] as const;

function statusTone(status: NotificationStatus): BadgeTone {
  switch (status) {
    case "TERKIRIM":
      return "green";
    case "TERJADWAL":
      return "gold";
    default:
      return "red";
  }
}

function describeTiming(row: AdminNotificationRow): string {
  const { notification } = row;

  if (notification.sentAt) {
    return `Dikirim ${formatDateTimeId(notification.sentAt)}`;
  }

  if (notification.scheduledAt) {
    return `Dijadwalkan ${formatDateTimeId(notification.scheduledAt)}`;
  }

  return "Belum dikirim";
}

export default function AdminNotificationsPage() {
  const { role } = useAuth();
  const readOnly = role === "STAFF";

  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pendingResend, setPendingResend] = useState<AdminNotificationRow | null>(null);
  const deferredSearch = useDeferredValue(search);

  const resend = useResendNotification();

  const query = useAdminNotifications({
    page,
    pageSize: PAGE_SIZE,
    status: status === "ALL" ? undefined : status,
    search: deferredSearch.trim() || undefined,
  });

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  const columns = [
    {
      key: "time",
      header: "Waktu",
      render: (row: AdminNotificationRow) => (
        <div className={styles.stack}>
          <strong>{formatDateTimeId(row.notification.createdAt)}</strong>
          <span>{describeTiming(row)}</span>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Pelanggan",
      render: (row: AdminNotificationRow) => (
        <div className={styles.stack}>
          <strong>{row.customerName}</strong>
          <span>{row.queueCode ? `Antrean ${row.queueCode}` : "Tanpa antrean"}</span>
        </div>
      ),
    },
    {
      key: "notification",
      header: "Notifikasi",
      render: (row: AdminNotificationRow) => (
        <div className={styles.stack}>
          <strong>{row.notification.title}</strong>
          <span>{NOTIFICATION_TYPE_LABELS[row.notification.type]}</span>
        </div>
      ),
    },
    {
      key: "channel",
      header: "Kanal",
      width: "8rem",
      render: (row: AdminNotificationRow) => (
        <Badge tone="neutral">
          {NOTIFICATION_CHANNEL_LABELS[row.notification.channel]}
        </Badge>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "9rem",
      render: (row: AdminNotificationRow) => (
        <div className={styles.statusCell}>
          <Badge tone={statusTone(row.notification.status)}>
            {NOTIFICATION_STATUS_LABELS[row.notification.status]}
          </Badge>
          {row.notification.retryCount > 0 ? (
            <span className={styles.retry}>
              {row.notification.retryCount}x percobaan
            </span>
          ) : null}
        </div>
      ),
    },
    ...(readOnly
      ? []
      : [
          {
            key: "actions",
            header: "",
            align: "right" as const,
            width: "8rem",
            render: (row: AdminNotificationRow) => (
              <button
                type="button"
                className={styles.resendAction}
                onClick={() => setPendingResend(row)}
              >
                Kirim ulang
              </button>
            ),
          },
        ]),
  ];

  const hasFilter = status !== "ALL" || search.trim() !== "";

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Notifikasi</h1>
          <p className={styles.lead}>
            Pantau notifikasi yang dikirim ke pelanggan, termasuk yang gagal terkirim
            agar bisa ditindaklanjuti.
          </p>
        </div>
      </header>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <Tabs
            value={status}
            onChange={(value) => {
              setStatus(value as StatusFilter);
              setPage(1);
            }}
            ariaLabel="Filter status notifikasi"
            items={STATUS_TABS.map((tab) => ({ ...tab }))}
          />
          <SearchInput
            label="Cari notifikasi"
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Cari nama pelanggan atau kode antrean…"
          />
        </div>

        {query.isError ? (
          <Alert tone="error" title="Gagal memuat notifikasi">
            <p>{getErrorMessage(query.error)}</p>
            <Button
              variant="secondary"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? "Memuat ulang…" : "Coba lagi"}
            </Button>
          </Alert>
        ) : null}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.notification.id}
          isLoading={query.isPending}
          caption="Daftar notifikasi pelanggan"
          emptyTitle={
            hasFilter ? "Notifikasi tidak ditemukan" : "Belum ada notifikasi"
          }
          emptyDescription={
            hasFilter
              ? "Coba ubah filter status atau kosongkan pencarian."
              : "Notifikasi otomatis muncul saat ada antrean dan booking yang berjalan."
          }
        />

        {meta && meta.total > 0 ? (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            pageSize={meta.pageSize}
            onChange={setPage}
            disabled={query.isFetching}
            className={styles.pagination}
          />
        ) : null}
      </section>

      <ConfirmDialog
        open={pendingResend !== null}
        title="Kirim ulang notifikasi?"
        description={
          pendingResend
            ? `Notifikasi "${pendingResend.notification.title}" untuk ${pendingResend.customerName} akan dikirim ulang ke pelanggan.`
            : ""
        }
        confirmLabel="Kirim ulang"
        tone="primary"
        isLoading={resend.isPending}
        onConfirm={() => {
          if (!pendingResend) return;
          resend.mutate(pendingResend.notification.id, {
            onSuccess: () => setPendingResend(null),
          });
        }}
        onClose={() => setPendingResend(null)}
      />
    </div>
  );
}
