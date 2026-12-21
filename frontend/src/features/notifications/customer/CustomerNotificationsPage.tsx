import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LinkButton } from "@/components/ui/LinkButton";
import { Pagination } from "@/components/ui/Pagination";
import { Skeleton } from "@/components/ui/Skeleton";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/shared/toast-context";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { formatDateTimeId } from "@/lib/date";
import {
  disablePushNotifications,
  enablePushNotifications,
  getPushStatus,
  type PushStatus,
} from "@/lib/push";
import type { AppNotification } from "@/types/notification";
import { NOTIFICATION_CHANNEL_LABELS } from "@/types/notification";
import {
  useCustomerNotifications,
  useMarkNotificationRead,
} from "../hooks/useNotifications";
import styles from "./CustomerNotificationsPage.module.css";

const PAGE_SIZE = 8;

type UnreadFilter = "ALL" | "UNREAD";

const FILTER_TABS = [
  { value: "ALL", label: "Semua" },
  { value: "UNREAD", label: "Belum dibaca" },
] as const;

function PushNotificationPanel() {
  const { pushToast } = useToast();
  const [pushStatus, setPushStatus] = useState<PushStatus | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = async () => {
    try {
      setPushStatus(await getPushStatus());
    } catch {
      setPushStatus({ supported: false, permission: "unsupported", subscribed: false });
    }
  };

  useEffect(() => {
    let active = true;
    getPushStatus()
      .then((result) => {
        if (active) setPushStatus(result);
      })
      .catch(() => {
        if (active) {
          setPushStatus({ supported: false, permission: "unsupported", subscribed: false });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleEnable = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await enablePushNotifications();
      await refresh();
      pushToast("Notifikasi browser diaktifkan.", "success");
    } catch (cause) {
      setError(getErrorMessage(cause, "Gagal mengaktifkan notifikasi browser."));
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  const handleDisable = async () => {
    setIsBusy(true);
    setError(null);
    try {
      await disablePushNotifications();
      await refresh();
      pushToast("Notifikasi browser dinonaktifkan.", "success");
    } catch (cause) {
      setError(getErrorMessage(cause, "Gagal menonaktifkan notifikasi browser."));
      await refresh();
    } finally {
      setIsBusy(false);
    }
  };

  let badgeTone: "neutral" | "green" | "red" = "neutral";
  let badgeLabel = "Memeriksa";
  let description = "Memeriksa dukungan notifikasi browser…";

  if (pushStatus) {
    if (!pushStatus.supported) {
      badgeTone = "neutral";
      badgeLabel = "Tidak didukung";
      description =
        "Browser ini belum mendukung Web Push. Gunakan browser modern lewat HTTPS atau localhost.";
    } else if (pushStatus.permission === "denied") {
      badgeTone = "red";
      badgeLabel = "Diblokir";
      description =
        "Izin notifikasi diblokir di browser ini. Buka pengaturan situs untuk mengizinkan notifikasi, lalu muat ulang halaman.";
    } else if (pushStatus.subscribed) {
      badgeTone = "green";
      badgeLabel = "Aktif";
      description =
        "Notifikasi browser aktif. Kamu akan menerima kabar booking dan antrean meski aplikasi tidak sedang dibuka.";
    } else if (pushStatus.permission === "granted") {
      badgeLabel = "Nonaktif";
      description =
        "Izin browser sudah diberikan. Aktifkan langganan agar notifikasi masuk ke perangkat ini.";
    } else {
      badgeLabel = "Nonaktif";
      description =
        "Aktifkan notifikasi browser untuk menerima kabar booking dan antrean meski aplikasi tidak sedang dibuka.";
    }
  }

  const canToggle =
    pushStatus?.supported === true && pushStatus.permission !== "denied";
  const isSubscribed = pushStatus?.subscribed === true;

  return (
    <section className={styles.pushPanel}>
      <div className={styles.pushCopy}>
        <div className={styles.pushHeading}>
          <h2 className={styles.pushTitle}>Notifikasi browser</h2>
          <Badge tone={badgeTone}>{badgeLabel}</Badge>
        </div>
        <p className={styles.pushLead}>{description}</p>
        {error ? (
          <Alert tone="error" title="Gagal mengatur notifikasi browser">
            <p>{error}</p>
          </Alert>
        ) : null}
      </div>

      {canToggle ? (
        <Button
          variant={isSubscribed ? "secondary" : "primary"}
          isLoading={isBusy}
          onClick={() => void (isSubscribed ? handleDisable() : handleEnable())}
        >
          {isSubscribed ? "Nonaktifkan" : "Aktifkan notifikasi browser"}
        </Button>
      ) : null}
    </section>
  );
}

export default function CustomerNotificationsPage() {
  const { status, role } = useAuth();
  const isCustomer = status === "authenticated" && role === "CUSTOMER";

  const [filter, setFilter] = useState<UnreadFilter>("ALL");
  const [page, setPage] = useState(1);
  const markRead = useMarkNotificationRead();

  const query = useCustomerNotifications(
    {
      page,
      pageSize: PAGE_SIZE,
      unreadOnly: filter === "UNREAD",
    },
    isCustomer,
  );

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  if (!isCustomer) {
    return (
      <div className={styles.page}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>Akun saya</p>
          <h1 className={styles.title}>Notifikasi</h1>
          <p className={styles.lead}>
            Semua kabar antrean dan booking kamu akan tampil di halaman ini.
          </p>
        </header>

        <section className={styles.panel}>
          <EmptyState
            title="Masuk sebagai pelanggan"
            description="Notifikasi akun hanya tersedia setelah kamu masuk sebagai pelanggan LineCut. Sementara itu, kamu tetap bisa melacak antrean lewat kode booking."
            action={<LinkButton to="/">Kembali ke beranda</LinkButton>}
          />
        </section>
      </div>
    );
  }

  const renderItem = (item: AppNotification) => {
    const unread = item.readAt === null;

    return (
      <li key={item.id} className={cn(styles.item, unread && styles.itemUnread)}>
        <div className={styles.itemBody}>
          <div className={styles.itemHeader}>
            <strong className={styles.itemTitle}>{item.title}</strong>
            {unread ? <Badge tone="gold">Baru</Badge> : null}
          </div>
          <p className={styles.message}>{item.message}</p>
          <div className={styles.meta}>
            <Badge tone="neutral">
              {NOTIFICATION_CHANNEL_LABELS[item.channel]}
            </Badge>
            {item.status === "GAGAL" ? (
              <Badge tone="red">Gagal terkirim</Badge>
            ) : null}
            <span className={styles.time}>{formatDateTimeId(item.createdAt)}</span>
          </div>
        </div>

        {unread ? (
          <Button
            variant="secondary"
            isLoading={markRead.isPending && markRead.variables === item.id}
            onClick={() => markRead.mutate(item.id)}
          >
            Tandai dibaca
          </Button>
        ) : null}
      </li>
    );
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Akun saya</p>
        <h1 className={styles.title}>Notifikasi</h1>
        <p className={styles.lead}>
          Semua kabar antrean dan booking kamu akan tampil di halaman ini.
        </p>
      </header>

      <PushNotificationPanel />

      <section className={styles.panel}>
        <Tabs
          value={filter}
          onChange={(value) => {
            setFilter(value as UnreadFilter);
            setPage(1);
          }}
          ariaLabel="Filter notifikasi"
          items={FILTER_TABS.map((tab) => ({ ...tab }))}
        />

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

        {query.isPending ? (
          <ul className={styles.list} aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <li key={`loading-${index}`} className={styles.item}>
                <div className={styles.itemBody}>
                  <Skeleton height="1.1rem" width="45%" />
                  <Skeleton height="0.85rem" width="90%" />
                  <Skeleton height="0.75rem" width="30%" />
                </div>
              </li>
            ))}
          </ul>
        ) : rows.length === 0 ? (
          <EmptyState
            title={
              filter === "UNREAD"
                ? "Tidak ada notifikasi baru"
                : "Belum ada notifikasi"
            }
            description={
              filter === "UNREAD"
                ? "Semua notifikasi kamu sudah dibaca."
                : "Notifikasi akan muncul di sini setelah kamu melakukan booking atau masuk antrean."
            }
            action={
              filter === "UNREAD" ? (
                <Button variant="secondary" onClick={() => setFilter("ALL")}>
                  Lihat semua notifikasi
                </Button>
              ) : (
                <LinkButton to="/booking">Buat booking</LinkButton>
              )
            }
          />
        ) : (
          <ul className={styles.list}>{rows.map(renderItem)}</ul>
        )}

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
