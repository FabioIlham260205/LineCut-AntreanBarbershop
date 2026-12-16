import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { getErrorMessage } from "@/lib/api/client";
import type { Booking, BookingStatus } from "@/types/booking";
import { useAdminBookings } from "../hooks/useAdminBookings";
import styles from "./AdminBookingsPage.module.css";

const PAGE_SIZE = 10;
type StatusFilter = "ALL" | BookingStatus;

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "Semua" },
  { value: "MENUNGGU_KONFIRMASI", label: "Menunggu" },
  { value: "TERKONFIRMASI", label: "Dikonfirmasi" },
  { value: "CHECK_IN", label: "Check-in" },
  { value: "SELESAI", label: "Selesai" },
  { value: "DIBATALKAN", label: "Batal" },
  { value: "NO_SHOW", label: "No-show" },
];

const STATUS_LABEL: Record<BookingStatus, string> = {
  MENUNGGU_KONFIRMASI: "Menunggu",
  TERKONFIRMASI: "Dikonfirmasi",
  CHECK_IN: "Check-in",
  SELESAI: "Selesai",
  DIBATALKAN: "Batal",
  NO_SHOW: "No-show",
};

function statusTone(status: BookingStatus): BadgeTone {
  switch (status) {
    case "SELESAI":
    case "TERKONFIRMASI":
      return "green";
    case "MENUNGGU_KONFIRMASI":
    case "CHECK_IN":
      return "gold";
    default:
      return "red";
  }
}

export default function AdminBookingsPage() {
  const [status, setStatus] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search);

  const query = useAdminBookings({
    page,
    pageSize: PAGE_SIZE,
    status: status === "ALL" ? undefined : status,
    search: deferredSearch.trim() || undefined,
  });

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const hasFilter = status !== "ALL" || search.trim() !== "";

  const columns = [
    {
      key: "code",
      header: "Booking",
      render: (row: Booking) => (
        <div className={styles.stack}>
          <Link className={styles.link} to={`/admin/bookings/${row.code}`}><strong>{row.code}</strong></Link>
          <span>{row.queueCode ?? "-"}</span>
        </div>
      ),
    },
    {
      key: "customer",
      header: "Pelanggan",
      render: (row: Booking) => (
        <div className={styles.stack}>
          <strong>{row.customerName}</strong>
          <span>{row.phone}</span>
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal",
      render: (row: Booking) => (
        <div className={styles.stack}>
          <strong>{row.visitDate}</strong>
          <span>{row.timeSlot}</span>
        </div>
      ),
    },
    {
      key: "service",
      header: "Layanan / Barber",
      render: (row: Booking) => (
        <div className={styles.stack}>
          <strong>{row.serviceName}</strong>
          <span>{row.barberName ?? "Barber belum ditetapkan"}</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "10rem",
      render: (row: Booking) => <Badge tone={statusTone(row.bookingStatus)}>{STATUS_LABEL[row.bookingStatus]}</Badge>,
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Manajemen Booking</h1>
          <p className={styles.lead}>Pantau booking masuk, cek detail, dan lakukan aksi operasional.</p>
        </div>
      </header>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <Tabs
            value={status}
            onChange={(value) => { setStatus(value as StatusFilter); setPage(1); }}
            ariaLabel="Filter status booking"
            items={STATUS_TABS.map((tab) => ({ ...tab }))}
          />
          <SearchInput
            label="Cari booking"
            value={search}
            onChange={(value) => { setSearch(value); setPage(1); }}
            placeholder="Cari kode, nama, atau nomor HP..."
          />
        </div>

        {query.isError ? (
          <Alert tone="error" title="Gagal memuat booking">
            <p>{getErrorMessage(query.error)}</p>
            <Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>
              {query.isFetching ? "Memuat ulang..." : "Coba lagi"}
            </Button>
          </Alert>
        ) : null}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.code}
          isLoading={query.isPending}
          caption="Daftar booking"
          emptyTitle={hasFilter ? "Booking tidak ditemukan" : "Belum ada booking"}
          emptyDescription={hasFilter ? "Coba ubah filter atau kata kunci pencarian." : "Booking baru akan muncul di sini."}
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
