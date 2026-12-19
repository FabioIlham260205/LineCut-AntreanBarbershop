import { useState } from "react";
import { Link } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { DataTable } from "@/components/ui/Table";
import type { DataTableColumn } from "@/components/ui/Table";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { getErrorMessage } from "@/lib/api/client";
import { formatClockId, todayInJakarta } from "@/lib/date";
import type {
  AdminDashboard,
  AdminDashboardQueue,
  AdminDashboardTotals,
} from "@/types/admin-dashboard";
import { useAdminDashboard } from "./hooks";
import styles from "./AdminDashboardPage.module.css";

function statItems(totals: AdminDashboardTotals) {
  return [
    {
      label: "Booking hari ini",
      value: totals.bookings,
      hint: `${totals.bookingQueues} antrean dari booking`,
    },
    {
      label: "Total antrean",
      value: totals.queues,
      hint: `${totals.walkIns} walk-in`,
    },
    {
      label: "Menunggu",
      value: totals.waiting,
      hint: "Belum dipanggil",
    },
    {
      label: "Sedang dilayani",
      value: totals.inService,
      hint: "Di kursi barber",
    },
    {
      label: "Selesai",
      value: totals.completed,
      hint: "Layanan tuntas",
    },
    {
      label: "Tidak hadir",
      value: totals.noShow,
      hint: "No-show hari ini",
    },
  ];
}

function DashboardSkeleton() {
  return (
    <>
      <div className={styles.stats}>
        {Array.from({ length: 6 }).map((_, index) => (
          <Card className={styles.stat} key={index}>
            <Skeleton height="0.7rem" width="55%" />
            <Skeleton height="2rem" width="35%" />
            <Skeleton height="0.7rem" width="70%" />
          </Card>
        ))}
      </div>
      <div className={styles.grid}>
        <Card className={styles.panel}>
          <Skeleton height="1rem" width="40%" />
          <Skeleton height="170px" />
        </Card>
        <Card className={styles.panel}>
          <Skeleton height="1rem" width="40%" />
          <Skeleton height="120px" />
        </Card>
      </div>
    </>
  );
}

function HourlyChart({ data }: { data: AdminDashboard }) {
  const peak = Math.max(
    1,
    ...data.hourly.map((point) => point.bookings + point.walkIns),
  );

  return (
    <div className={styles.chartWrap}>
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <i className={styles.swatchBooking} /> Booking
        </span>
        <span className={styles.legendItem}>
          <i className={styles.swatchWalkIn} /> Walk-in
        </span>
      </div>
      <div className={styles.chart} role="img" aria-label="Distribusi antrean per jam">
        {data.hourly.map((point) => {
          const total = point.bookings + point.walkIns;
          return (
            <div className={styles.chartCol} key={point.hour}>
              <div
                className={styles.chartStack}
                title={`${point.hour} · ${point.bookings} booking · ${point.walkIns} walk-in`}
              >
                <span
                  className={styles.chartBooking}
                  style={{ height: `${(point.bookings / peak) * 100}%` }}
                />
                <span
                  className={styles.chartWalkIn}
                  style={{ height: `${(point.walkIns / peak) * 100}%` }}
                />
              </div>
              <span className={styles.chartCount}>{total > 0 ? total : ""}</span>
              <span className={styles.chartLabel}>{point.hour.slice(0, 2)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const today = todayInJakarta();
  const [date, setDate] = useState(today);
  const query = useAdminDashboard(date);
  const data = query.data;

  const columns: DataTableColumn<AdminDashboardQueue>[] = [
    {
      key: "code",
      header: "Antrean",
      width: "7rem",
      render: (row) => (
        <Link to={`/admin/queue/${row.queue.id}`} className={styles.queueCode}>
          {row.queue.queueCode}
        </Link>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      render: (row) => (
        <div className={styles.stack}>
          <strong>{row.customerName}</strong>
          <span>{row.queue.serviceName}</span>
        </div>
      ),
    },
    {
      key: "barber",
      header: "Barber",
      render: (row) => <span className={styles.muted}>{row.barberName ?? "Belum ditentukan"}</span>,
    },
    {
      key: "status",
      header: "Status",
      width: "9rem",
      render: (row) => <StatusBadge status={row.queue.status} />,
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Konsol Admin"
        title="Ringkasan Operasional"
        description="Pantau antrean, kapasitas barber, dan aktivitas barbershop pada tanggal yang dipilih."
        action={
          <div className={styles.dateField}>
            <Input
              label="Tanggal"
              type="date"
              value={date}
              max={today}
              onChange={(event) => setDate(event.target.value || today)}
            />
          </div>
        }
      />

      {query.isError && !data ? (
        <Alert tone="error" title="Gagal memuat ringkasan">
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

      {!data ? (
        query.isError ? null : <DashboardSkeleton />
      ) : (
        <>
          <section className={styles.stats} aria-label="Ringkasan angka operasional">
            {statItems(data.totals).map((item) => (
              <Card className={styles.stat} key={item.label}>
                <p className={styles.statLabel}>{item.label}</p>
                <strong className={styles.statValue}>{item.value}</strong>
                <span className={styles.statHint}>{item.hint}</span>
              </Card>
            ))}
          </section>

          <div className={styles.grid}>
            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Antrean per jam</h2>
                  <p className={styles.panelHint}>
                    {data.hourly.length > 0
                      ? `Akumulasi ${data.hourly[0].hour}-${data.hourly[data.hourly.length - 1].hour} WIB`
                      : "Distribusi per jam"}
                  </p>
                </div>
                <Badge tone="gold">{data.hourly.reduce((total, point) => total + point.bookings + point.walkIns, 0)} antrean</Badge>
              </div>
              <HourlyChart data={data} />
            </Card>

            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Status barber</h2>
                  <p className={styles.panelHint}>
                    {data.barberStatus.filter((barber) => barber.status === "DILAYANI").length} dari{" "}
                    {data.barberStatus.length} sedang melayani
                  </p>
                </div>
              </div>
              {data.barberStatus.length === 0 ? (
                <p className={styles.muted}>Belum ada barber aktif.</p>
              ) : (
                <ul className={styles.barberList}>
                  {data.barberStatus.map((barber) => (
                    <li className={styles.barberRow} key={barber.id}>
                      <Avatar name={barber.name} size="sm" />
                      <div className={styles.barberCopy}>
                        <strong>{barber.name}</strong>
                        <span>
                          Kursi {barber.chairNumber ?? "-"} · {barber.specialty ?? "Barber"}
                        </span>
                      </div>
                      {barber.status === "DILAYANI" && barber.currentQueueCode ? (
                        <Badge tone="green">{barber.currentQueueCode}</Badge>
                      ) : (
                        <Badge tone="neutral">Tersedia</Badge>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Antrean berikutnya</h2>
                  <p className={styles.panelHint}>Lima antrean terdekat untuk dipanggil</p>
                </div>
                <Link to="/admin/queue" className={styles.panelLink}>
                  Lihat semua
                </Link>
              </div>
              <DataTable
                columns={columns}
                rows={data.nextQueues}
                rowKey={(row) => row.queue.id}
                emptyTitle="Tidak ada antrean menunggu"
                emptyDescription="Semua antrean hari ini sudah dipanggil atau selesai."
                emptyHeadingLevel="h3"
              />
            </Card>

            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Aktivitas terbaru</h2>
                  <p className={styles.panelHint}>Delapan aksi terakhir di barbershop</p>
                </div>
              </div>
              {data.activity.length === 0 ? (
                <p className={styles.muted}>Belum ada aktivitas tercatat.</p>
              ) : (
                <ul className={styles.activityList}>
                  {data.activity.map((item) => (
                    <li className={styles.activityRow} key={item.id}>
                      <span className={styles.activityTime}>
                        {formatClockId(item.createdAt)}
                      </span>
                      <div className={styles.activityCopy}>
                        <strong>{item.actorName ?? "Sistem"}</strong>
                        <span>{item.description ?? item.action}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
