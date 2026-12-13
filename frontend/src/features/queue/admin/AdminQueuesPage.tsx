import { useDeferredValue, useState } from "react";
import type { QueueStatus } from "@linecut/shared";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import type { ButtonVariant } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable } from "@/components/ui/Table";
import type { DataTableColumn } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { useBarbers } from "@/features/staff/hooks/useStaff";
import { getErrorMessage } from "@/lib/api/client";
import { formatClockId, todayInJakarta } from "@/lib/date";
import type { AdminQueueAction, AdminQueueSummary } from "@/types/admin-queue";
import { useAdminQueueAction, useAdminQueues } from "../adminHooks";
import styles from "./AdminQueuesPage.module.css";

const PAGE_SIZE = 10;
type StatusFilter = "ALL" | QueueStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "MENUNGGU", label: "Menunggu" },
  { value: "DIPANGGIL", label: "Dipanggil" },
  { value: "DILAYANI", label: "Dilayani" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DIBATALKAN", label: "Batal" },
  { value: "NO_SHOW", label: "No-show" },
];

interface QuickAction {
  action: AdminQueueAction;
  label: string;
  variant: ButtonVariant;
  disabled?: boolean;
  title?: string;
}

function actionsFor(row: AdminQueueSummary): QuickAction[] {
  switch (row.queue.status) {
    case "MENUNGGU":
      return [
        {
          action: "call",
          label: "Panggil",
          variant: "primary",
          disabled: !row.queue.barberId,
          title: row.queue.barberId
            ? undefined
            : "Tentukan barber terlebih dahulu lewat detail antrean.",
        },
        { action: "cancel", label: "Batalkan", variant: "secondary" },
      ];
    case "DIPANGGIL":
      return [
        { action: "start", label: "Mulai", variant: "primary" },
        { action: "no-show", label: "No-show", variant: "secondary" },
        { action: "cancel", label: "Batalkan", variant: "secondary" },
      ];
    case "DILAYANI":
      return [{ action: "finish", label: "Selesai", variant: "primary" }];
    default:
      return [];
  }
}

function sourceLabel(source: AdminQueueSummary["queue"]["source"]): string {
  return source === "BOOKING" ? "Booking" : "Walk-in";
}

export default function AdminQueuesPage() {
  const [date, setDate] = useState(todayInJakarta());
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [barberId, setBarberId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search);

  const barbersQuery = useBarbers();
  const query = useAdminQueues({
    page,
    pageSize: PAGE_SIZE,
    date,
    status: status === "ALL" ? undefined : status,
    barberId: barberId || undefined,
    search: deferredSearch.trim() || undefined,
  });
  const action = useAdminQueueAction();

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const hasFilter =
    status !== "ALL" || barberId !== "" || search.trim() !== "" || date !== todayInJakarta();

  const barberOptions = [
    { value: "", label: "Semua barber" },
    ...(barbersQuery.data ?? [])
      .filter((barber) => barber.isActive)
      .map((barber) => ({ value: barber.id, label: barber.name })),
  ];

  const columns: DataTableColumn<AdminQueueSummary>[] = [
    {
      key: "queue",
      header: "Antrean",
      width: "9rem",
      render: (row) => (
        <div className={styles.stack}>
          <strong className={styles.code}>{row.queue.queueCode}</strong>
          <span>
            {sourceLabel(row.queue.source)} · {formatClockId(row.queue.createdAt)}
          </span>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Pelanggan",
      render: (row) => (
        <div className={styles.stack}>
          <strong>{row.customerName}</strong>
          <span>{row.customerPhone}</span>
        </div>
      ),
    },
    {
      key: "service",
      header: "Layanan / Barber",
      render: (row) => (
        <div className={styles.stack}>
          <strong>{row.serviceNameDb}</strong>
          <span>
            {row.barberName ?? "Barber belum ditentukan"}
            {row.chairNumber ? ` · Kursi ${row.chairNumber}` : ""}
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "9rem",
      render: (row) => <StatusBadge status={row.queue.status} />,
    },
    {
      key: "actions",
      header: "Aksi",
      width: "14rem",
      render: (row) => {
        const quickActions = actionsFor(row);
        if (quickActions.length === 0) return <span className={styles.muted}>—</span>;

        return (
          <div className={styles.actions}>
            {quickActions.map((item) => (
              <Button
                key={item.action}
                variant={item.variant}
                className={styles.actionButton}
                disabled={item.disabled || action.isPending}
                title={item.title}
                isLoading={
                  action.isPending &&
                  action.variables?.id === row.queue.id &&
                  action.variables?.action === item.action
                }
                onClick={() => action.mutate({ id: row.queue.id, action: item.action })}
              >
                {item.label}
              </Button>
            ))}
          </div>
        );
      },
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Manajemen Antrean</h1>
          <p className={styles.lead}>
            Pantau antrean harian, panggil pelanggan, dan perbarui status layanan.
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
            ariaLabel="Filter status antrean"
            items={STATUS_TABS.map((tab) => ({ ...tab }))}
          />
          <div className={styles.filters}>
            <Input
              label="Tanggal"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Barber"
              value={barberId}
              options={barberOptions}
              onChange={(event) => {
                setBarberId(event.target.value);
                setPage(1);
              }}
            />
            <SearchInput
              label="Cari antrean"
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Cari kode, nama, atau nomor HP..."
            />
          </div>
        </div>

        {query.isError ? (
          <Alert tone="error" title="Gagal memuat antrean">
            <p>{getErrorMessage(query.error)}</p>
            <Button
              variant="secondary"
              onClick={() => void query.refetch()}
              disabled={query.isFetching}
            >
              {query.isFetching ? "Memuat ulang..." : "Coba lagi"}
            </Button>
          </Alert>
        ) : null}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.queue.id}
          isLoading={query.isPending}
          caption="Daftar antrean harian"
          emptyTitle={hasFilter ? "Antrean tidak ditemukan" : "Belum ada antrean"}
          emptyDescription={
            hasFilter
              ? "Coba ubah tanggal, filter status, barber, atau kata kunci pencarian."
              : "Antrean booking dan walk-in akan muncul di sini."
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
    </div>
  );
}
