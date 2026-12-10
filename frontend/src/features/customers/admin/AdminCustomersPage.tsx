import { useDeferredValue, useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable } from "@/components/ui/Table";
import { getErrorMessage } from "@/lib/api/client";
import type { AdminCustomerRow } from "@/types/admin";
import { useAdminCustomers } from "../hooks/useAdminCustomers";
import styles from "./AdminCustomersPage.module.css";

const PAGE_SIZE = 10;

export default function AdminCustomersPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const deferredSearch = useDeferredValue(search);

  const query = useAdminCustomers({ page, pageSize: PAGE_SIZE, search: deferredSearch.trim() || undefined });
  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;
  const hasFilter = search.trim() !== "";

  const columns = [
    {
      key: "name",
      header: "Pelanggan",
      render: (row: AdminCustomerRow) => (
        <div className={styles.stack}>
          <Link className={styles.link} to={`/admin/customers/${row.id}`}><strong>{row.name}</strong></Link>
          <span>{row.phone}</span>
        </div>
      ),
    },
    {
      key: "email",
      header: "Email",
      render: (row: AdminCustomerRow) => <span>{row.email ?? "-"}</span>,
    },
    {
      key: "type",
      header: "Tipe",
      width: "8rem",
      render: (row: AdminCustomerRow) => <Badge tone={row.isRegistered ? "green" : "neutral"}>{row.isRegistered ? "Terdaftar" : "Guest"}</Badge>,
    },
    {
      key: "total",
      header: "Total booking",
      width: "8rem",
      render: (row: AdminCustomerRow) => <span>{row.totalBookings}</span>,
    },
    {
      key: "lastVisit",
      header: "Kunjungan terakhir",
      render: (row: AdminCustomerRow) => <span>{row.lastVisitAt ? new Date(row.lastVisitAt).toLocaleDateString("id-ID") : "-"}</span>,
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Manajemen Customer</h1>
          <p className={styles.lead}>Lihat data pelanggan dan riwayat booking mereka.</p>
        </div>
      </header>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <div />
          <SearchInput label="Cari customer" value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Cari nama, HP, atau email..." />
        </div>

        {query.isError ? (
          <Alert tone="error" title="Gagal memuat customer">
            <p>{getErrorMessage(query.error)}</p>
            <Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>{query.isFetching ? "Memuat ulang..." : "Coba lagi"}</Button>
          </Alert>
        ) : null}

        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          isLoading={query.isPending}
          caption="Daftar customer"
          emptyTitle={hasFilter ? "Customer tidak ditemukan" : "Belum ada customer"}
          emptyDescription={hasFilter ? "Coba ubah kata kunci pencarian." : "Data customer akan muncul di sini."}
        />

        {meta && meta.total > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} pageSize={meta.pageSize} onChange={setPage} disabled={query.isFetching} className={styles.pagination} />
        ) : null}
      </section>
    </div>
  );
}
