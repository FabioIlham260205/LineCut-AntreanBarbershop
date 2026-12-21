import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { DataTable } from "@/components/ui/Table";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateTimeId } from "@/lib/date";
import type { AdminAccountInput, SuperAdminRow } from "@/types/admin";
import {
  useSaveSuperAdmin,
  useSuperAdmins,
  useToggleSuperAdminStatus,
} from "../hooks/useSuperAdmin";
import { AdminForm } from "./components/AdminForm";
import styles from "./AdminAccountsPage.module.css";

const EMPTY_ADMINS: SuperAdminRow[] = [];

function matchesSearch(term: string, values: Array<string | number | null | undefined>): boolean {
  if (!term) return true;

  return values
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ")
    .toLowerCase()
    .includes(term);
}

export default function AdminAccountsPage() {
  const navigate = useNavigate();
  const adminsQuery = useSuperAdmins();
  const saveAdmin = useSaveSuperAdmin();
  const toggleStatus = useToggleSuperAdminStatus();

  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<SuperAdminRow | null>(null);

  const admins = adminsQuery.data ?? EMPTY_ADMINS;
  const term = search.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      admins.filter((admin) =>
        matchesSearch(term, [admin.fullName, admin.email, admin.shift]),
      ),
    [admins, term],
  );

  const activeCount = admins.filter((admin) => admin.isActive).length;
  const actionsToday = admins.reduce((total, admin) => total + admin.actionsToday, 0);

  const handleCreate = async (values: AdminAccountInput) => {
    try {
      await saveAdmin.mutateAsync({ values });
      setCreateOpen(false);
    } catch {
      // The mutation already shows the error; keep the modal open for a retry.
    }
  };

  const confirmToggle = async () => {
    if (!pendingToggle) return;

    try {
      await toggleStatus.mutateAsync({
        id: pendingToggle.id,
        isActive: !pendingToggle.isActive,
      });
      setPendingToggle(null);
    } catch {
      // Keep the dialog open so the action can be retried.
    }
  };

  const columns = [
    {
      key: "admin",
      header: "Admin",
      render: (admin: SuperAdminRow) => (
        <Link to={`/super-admin/admins/${admin.id}`} className={styles.identity}>
          <Avatar name={admin.fullName} size="md" />
          <div className={styles.identityCopy}>
            <strong>{admin.fullName}</strong>
            <span>{admin.email}</span>
          </div>
        </Link>
      ),
    },
    {
      key: "shift",
      header: "Shift",
      render: (admin: SuperAdminRow) => (
        <span className={styles.muted}>{admin.shift ?? "-"}</span>
      ),
    },
    {
      key: "lastLogin",
      header: "Terakhir masuk",
      render: (admin: SuperAdminRow) => (
        <span className={styles.muted}>
          {admin.lastLoginAt ? formatDateTimeId(admin.lastLoginAt) : "Belum pernah"}
        </span>
      ),
    },
    {
      key: "actionsToday",
      header: "Aksi hari ini",
      align: "center" as const,
      width: "8rem",
      render: (admin: SuperAdminRow) => (
        <span className={styles.actionsCount}>{admin.actionsToday}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      width: "7rem",
      render: (admin: SuperAdminRow) => (
        <Badge tone={admin.isActive ? "green" : "neutral"}>
          {admin.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "menu",
      header: "",
      align: "right" as const,
      width: "4rem",
      render: (admin: SuperAdminRow) => (
        <Dropdown
          label={`Aksi untuk ${admin.fullName}`}
          items={[
            {
              label: "Lihat detail",
              onSelect: () => navigate(`/super-admin/admins/${admin.id}`),
            },
            {
              label: admin.isActive ? "Nonaktifkan" : "Aktifkan",
              tone: admin.isActive ? "danger" : "default",
              onSelect: () => setPendingToggle(admin),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Konsol Super Admin</p>
          <h1 className={styles.title}>Manajemen Admin</h1>
          <p className={styles.lead}>
            Kelola akun admin barbershop, pantau aktivitas harian, dan atur akses masuk
            ke konsol admin LineCut.
          </p>
        </div>

        <Button
          leftIcon={<span aria-hidden="true">+</span>}
          onClick={() => {
            saveAdmin.reset();
            setCreateOpen(true);
          }}
        >
          Tambah admin
        </Button>
      </header>

      <section className={styles.stats} aria-label="Ringkasan admin">
        <div className={styles.stat}>
          <p className={styles.statLabel}>Total admin</p>
          <strong className={styles.statValue}>
            {adminsQuery.isPending ? "-" : admins.length}
          </strong>
          <span className={styles.statHint}>{activeCount} aktif</span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Admin nonaktif</p>
          <strong className={styles.statValue}>
            {adminsQuery.isPending ? "-" : admins.length - activeCount}
          </strong>
          <span className={styles.statHint}>Tidak bisa masuk konsol</span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Aksi hari ini</p>
          <strong className={styles.statValue}>
            {adminsQuery.isPending ? "-" : actionsToday}
          </strong>
          <span className={styles.statHint}>Dari seluruh admin</span>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <SearchInput
            label="Cari admin"
            value={search}
            onChange={setSearch}
            placeholder="Cari nama, email, atau shift…"
          />
        </div>

        {adminsQuery.isError ? (
          <Alert tone="error" title="Gagal memuat admin">
            <p>{getErrorMessage(adminsQuery.error)}</p>
            <Button
              variant="secondary"
              onClick={() => void adminsQuery.refetch()}
              disabled={adminsQuery.isFetching}
            >
              {adminsQuery.isFetching ? "Memuat ulang…" : "Coba lagi"}
            </Button>
          </Alert>
        ) : null}

        <DataTable
          columns={columns}
          rows={filtered}
          rowKey={(admin) => admin.id}
          isLoading={adminsQuery.isPending}
          emptyTitle={term ? "Admin tidak ditemukan" : "Belum ada admin"}
          emptyDescription={
            term
              ? "Coba kata kunci lain atau kosongkan pencarian."
              : "Tambahkan admin pertama untuk membantu operasional barbershop."
          }
          emptyAction={
            !term ? (
              <Button
                onClick={() => {
                  saveAdmin.reset();
                  setCreateOpen(true);
                }}
              >
                Tambah admin
              </Button>
            ) : undefined
          }
        />
      </section>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Tambah admin"
        description="Admin baru bisa langsung masuk konsol dengan kata sandi yang dibuat di sini."
        className={styles.dialog}
      >
        <AdminForm
          key={createOpen ? "new-admin" : "closed"}
          onSubmit={(values) => void handleCreate(values)}
          onCancel={() => setCreateOpen(false)}
          isSubmitting={saveAdmin.isPending}
          formError={saveAdmin.isError ? getErrorMessage(saveAdmin.error) : null}
        />
      </Modal>

      <ConfirmDialog
        open={pendingToggle !== null}
        title={pendingToggle?.isActive ? "Nonaktifkan admin?" : "Aktifkan kembali?"}
        description={
          pendingToggle
            ? pendingToggle.isActive
              ? `${pendingToggle.fullName} tidak akan bisa masuk ke konsol admin sampai diaktifkan kembali.`
              : `${pendingToggle.fullName} akan bisa masuk kembali ke konsol admin.`
            : ""
        }
        confirmLabel={pendingToggle?.isActive ? "Nonaktifkan" : "Aktifkan"}
        tone={pendingToggle?.isActive ? "danger" : "primary"}
        isLoading={toggleStatus.isPending}
        onConfirm={() => void confirmToggle()}
        onClose={() => setPendingToggle(null)}
      />
    </div>
  );
}
