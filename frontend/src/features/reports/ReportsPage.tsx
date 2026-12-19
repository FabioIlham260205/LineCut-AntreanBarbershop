import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { DataTable } from "@/components/ui/Table";
import type { DataTableColumn } from "@/components/ui/Table";
import { PageHeader } from "@/components/shared/PageHeader";
import { getErrorMessage } from "@/lib/api/client";
import { formatShortDateId, todayInJakarta } from "@/lib/date";
import type { ReportBarber, ReportTotals } from "@/types/report";
import { useAdminReports, useExportReports } from "./hooks";
import styles from "./ReportsPage.module.css";

function totalItems(totals: ReportTotals) {
  return [
    { label: "Booking", value: totals.bookings },
    { label: "Walk-in", value: totals.walkIns },
    { label: "Selesai", value: totals.completed },
    { label: "Dibatalkan", value: totals.cancellations },
    { label: "Tidak hadir", value: totals.noShow },
    { label: "Total antrean", value: totals.queues },
  ];
}

function ReportsSkeleton() {
  return (
    <>
      <div className={styles.totals}>
        {Array.from({ length: 6 }).map((_, index) => (
          <Card className={styles.totalCard} key={index}>
            <Skeleton height="0.7rem" width="55%" />
            <Skeleton height="1.7rem" width="40%" />
          </Card>
        ))}
      </div>
      <Card className={styles.panel}>
        <Skeleton height="1rem" width="35%" />
        <Skeleton height="200px" />
      </Card>
    </>
  );
}

export default function ReportsPage() {
  const today = todayInJakarta();
  const [from, setFrom] = useState(`${today.slice(0, 7)}-01`);
  const [to, setTo] = useState(today);

  const rangeValid = Boolean(from && to && from <= to);
  const query = useAdminReports(from, to, rangeValid);
  const exportReports = useExportReports();
  const data = query.data;

  const columns: DataTableColumn<ReportBarber>[] = [
    {
      key: "barber",
      header: "Barber",
      render: (row) => (
        <div className={styles.stack}>
          <strong>{row.name}</strong>
          <span>Kursi {row.chairNumber ?? "-"}</span>
        </div>
      ),
    },
    {
      key: "booking",
      header: "Booking",
      align: "right",
      render: (row) => row.bookingCount,
    },
    {
      key: "walkIn",
      header: "Walk-in",
      align: "right",
      render: (row) => row.walkInCount,
    },
    {
      key: "completed",
      header: "Selesai",
      align: "right",
      render: (row) => row.completedCount,
    },
    {
      key: "avg",
      header: "Rata-rata durasi",
      align: "right",
      render: (row) => `${row.avgDurationMinutes} mnt`,
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Konsol Admin"
        title="Laporan & Analitik"
        description="Rekap performa antrean dan booking pada rentang tanggal tertentu, siap diekspor untuk evaluasi."
        action={
          <Button
            variant="secondary"
            isLoading={exportReports.isPending}
            disabled={!rangeValid || !data}
            onClick={() => exportReports.mutate({ from, to })}
          >
            Export CSV
          </Button>
        }
      />

      <Card className={styles.filters}>
        <Input
          label="Dari tanggal"
          type="date"
          value={from}
          max={to || today}
          onChange={(event) => setFrom(event.target.value)}
        />
        <Input
          label="Sampai tanggal"
          type="date"
          value={to}
          min={from || undefined}
          max={today}
          onChange={(event) => setTo(event.target.value)}
        />
        <div className={styles.rangeNote}>
          <span>Periode aktif</span>
          <strong>
            {from ? formatShortDateId(from) : "-"} - {to ? formatShortDateId(to) : "-"}
          </strong>
        </div>
      </Card>

      {!rangeValid ? (
        <Alert tone="warning" title="Rentang tanggal belum valid">
          <p>Tanggal awal harus sama atau lebih awal dari tanggal akhir.</p>
        </Alert>
      ) : null}

      {rangeValid && query.isError ? (
        <Alert tone="error" title="Gagal memuat laporan">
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

      {!rangeValid ? null : query.isPending || !data ? (
        <ReportsSkeleton />
      ) : (
        <>
          <section className={styles.totals} aria-label="Total laporan">
            {totalItems(data.totals).map((item) => (
              <Card className={styles.totalCard} key={item.label}>
                <p className={styles.totalLabel}>{item.label}</p>
                <strong className={styles.totalValue}>{item.value}</strong>
              </Card>
            ))}
          </section>

          <Card className={styles.panel}>
            <div className={styles.panelHeader}>
              <div>
                <h2 className={styles.panelTitle}>Performa per barber</h2>
                <p className={styles.panelHint}>
                  {data.perBarber.length} barber pada periode ini
                </p>
              </div>
            </div>
            <DataTable
              columns={columns}
              rows={data.perBarber}
              rowKey={(row) => row.barberId}
              emptyTitle="Belum ada data barber"
              emptyDescription="Tambahkan barber atau pilih rentang tanggal lain."
              emptyHeadingLevel="h3"
            />
          </Card>
        </>
      )}
    </div>
  );
}
