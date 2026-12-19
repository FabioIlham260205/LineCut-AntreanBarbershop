import { Link } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { PageHeader } from "@/components/shared/PageHeader";
import { getErrorMessage } from "@/lib/api/client";
import { formatClockId } from "@/lib/date";
import type { SuperAdminDashboardTotals } from "@/types/super-admin-dashboard";
import { useSuperAdminDashboard } from "./hooks";
import styles from "./SuperAdminDashboardPage.module.css";

interface StatItem {
  key: keyof SuperAdminDashboardTotals;
  label: string;
  hint: string;
  to: string;
}

const STAT_ITEMS: StatItem[] = [
  {
    key: "admins",
    label: "Admin aktif",
    hint: "Bisa masuk konsol admin",
    to: "/super-admin/admins",
  },
  {
    key: "barbers",
    label: "Barber",
    hint: "Terdaftar di barbershop",
    to: "/admin/barbers",
  },
  {
    key: "customers",
    label: "Customer",
    hint: "Database pelanggan",
    to: "/admin/customers",
  },
  {
    key: "bookings",
    label: "Booking",
    hint: "Seluruh riwayat",
    to: "/admin/bookings",
  },
  {
    key: "queues",
    label: "Antrean",
    hint: "Seluruh riwayat",
    to: "/admin/queue",
  },
];

const QUICK_LINKS = [
  {
    to: "/super-admin/admins",
    title: "Manajemen admin",
    description: "Tambah, ubah, atau nonaktifkan akun admin barbershop.",
  },
  {
    to: "/super-admin/monitoring",
    title: "Monitoring sistem",
    description: "Telusuri audit log seluruh aktivitas aplikasi.",
  },
  {
    to: "/super-admin/settings",
    title: "Pengaturan barbershop",
    description: "Atur jam operasional, aturan antrean, dan notifikasi.",
  },
];

function DashboardSkeleton() {
  return (
    <>
      <div className={styles.stats}>
        {Array.from({ length: 5 }).map((_, index) => (
          <Card className={styles.stat} key={index}>
            <Skeleton height="0.7rem" width="60%" />
            <Skeleton height="1.9rem" width="35%" />
            <Skeleton height="0.7rem" width="80%" />
          </Card>
        ))}
      </div>
      <Card className={styles.panel}>
        <Skeleton height="1rem" width="35%" />
        <Skeleton height="180px" />
      </Card>
    </>
  );
}

export default function SuperAdminDashboardPage() {
  const query = useSuperAdminDashboard();
  const data = query.data;

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Konsol Super Admin"
        title="Dashboard"
        description="Ringkasan seluruh data barbershop dan aktivitas terbaru dalam satu tampilan."
      />

      {query.isError && !data ? (
        <Alert tone="error" title="Gagal memuat dashboard">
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
          <section className={styles.stats} aria-label="Total data barbershop">
            {STAT_ITEMS.map((item) => (
              <Link to={item.to} className={styles.statLink} key={item.key}>
                <Card className={styles.stat}>
                  <p className={styles.statLabel}>{item.label}</p>
                  <strong className={styles.statValue}>{data.totals[item.key]}</strong>
                  <span className={styles.statHint}>{item.hint}</span>
                </Card>
              </Link>
            ))}
          </section>

          <div className={styles.grid}>
            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Aktivitas terbaru</h2>
                  <p className={styles.panelHint}>Sepuluh aksi terakhir di sistem</p>
                </div>
                <Link to="/super-admin/monitoring" className={styles.panelLink}>
                  Buka monitoring
                </Link>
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
                      <Badge tone="neutral">{item.category}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card className={styles.panel}>
              <div className={styles.panelHeader}>
                <div>
                  <h2 className={styles.panelTitle}>Aksi cepat</h2>
                  <p className={styles.panelHint}>Tugas yang sering dipakai</p>
                </div>
              </div>
              <ul className={styles.linkList}>
                {QUICK_LINKS.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className={styles.quickLink}>
                      <strong>{link.title}</strong>
                      <span>{link.description}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
