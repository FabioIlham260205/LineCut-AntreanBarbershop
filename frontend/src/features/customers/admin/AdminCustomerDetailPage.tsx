import { Link, useParams } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/Table";
import { Skeleton } from "@/components/ui/Skeleton";
import { getErrorMessage } from "@/lib/api/client";
import type { AdminCustomerBooking } from "@/types/admin";
import { useAdminCustomer } from "../hooks/useAdminCustomers";
import styles from "./AdminCustomerDetailPage.module.css";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.row}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function AdminCustomerDetailPage() {
  const { id = "" } = useParams();
  const query = useAdminCustomer(id);
  const customer = query.data;

  const columns = [
    { key: "code", header: "Kode", render: (r: AdminCustomerBooking) => <strong>{r.code}</strong> },
    { key: "date", header: "Jadwal", render: (r: AdminCustomerBooking) => <span>{r.visitDate} {r.timeSlot}</span> },
    { key: "service", header: "Layanan", render: (r: AdminCustomerBooking) => <span>{r.serviceName}</span> },
    { key: "barber", header: "Barber", render: (r: AdminCustomerBooking) => <span>{r.barberName ?? "-"}</span> },
    { key: "status", header: "Status booking", render: (r: AdminCustomerBooking) => <span>{r.bookingStatus}</span> },
    { key: "queue", header: "Status antrean", render: (r: AdminCustomerBooking) => <span>{r.status}</span> },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Operasional</p>
          <h1 className={styles.title}>Detail Customer</h1>
          <p className={styles.lead}>Informasi pelanggan dan riwayat booking terakhir.</p>
        </div>
        <Link className={styles.back} to="/admin/customers">← Kembali ke daftar</Link>
      </header>

      {query.isLoading ? (
        <div className={styles.card}><Skeleton width="100%" height="12rem" /></div>
      ) : query.isError || !customer ? (
        <Alert tone="error" title="Gagal memuat customer">
          <p>{query.isError ? getErrorMessage(query.error) : "Customer tidak ditemukan."}</p>
          <Button variant="secondary" onClick={() => void query.refetch()} disabled={query.isFetching}>{query.isFetching ? "Memuat ulang..." : "Coba lagi"}</Button>
        </Alert>
      ) : (
        <>
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <div>
                <p className={styles.name}>{customer.name}</p>
                <p className={styles.sub}>{customer.phone}{customer.email ? ` · ${customer.email}` : ""}</p>
              </div>
              <Badge tone={customer.isRegistered ? "green" : "neutral"}>{customer.isRegistered ? "Terdaftar" : "Guest"}</Badge>
            </div>
            <dl className={styles.dl}>
              <Row label="Total booking" value={String(customer.totalBookings)} />
              <Row label="Kunjungan terakhir" value={customer.lastVisitAt ? new Date(customer.lastVisitAt).toLocaleDateString("id-ID") : "-"} />
              <Row label="Catatan rambut" value={customer.hairNotes ?? "-"} />
              <Row label="Terdaftar sejak" value={new Date(customer.createdAt).toLocaleDateString("id-ID")} />
            </dl>
          </section>

          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Riwayat booking (50 terakhir)</h2>
            <DataTable
              columns={columns}
              rows={customer.recentBookings ?? []}
              rowKey={(r) => r.code}
              caption="Riwayat booking customer"
              emptyTitle="Belum ada riwayat"
              emptyDescription="Booking customer akan muncul di sini."
            />
          </section>
        </>
      )}
    </div>
  );
}
