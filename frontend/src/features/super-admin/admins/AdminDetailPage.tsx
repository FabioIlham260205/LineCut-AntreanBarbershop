import { useState } from "react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/Skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateTimeId } from "@/lib/date";
import type { AdminAccountInput } from "@/types/admin";
import { ROLE_LABELS } from "@/types/auth";
import {
  useSaveSuperAdmin,
  useSuperAdminDetail,
  useToggleSuperAdminStatus,
} from "../hooks/useSuperAdmin";
import { AdminForm } from "./components/AdminForm";
import styles from "./AdminDetailPage.module.css";

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className={styles.infoRow}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function AdminDetailPage() {
  const { id } = useParams<{ id: string }>();
  const detailQuery = useSuperAdminDetail(id ?? "");
  const saveAdmin = useSaveSuperAdmin();
  const toggleStatus = useToggleSuperAdminStatus();

  const [editOpen, setEditOpen] = useState(false);
  const [statusConfirmOpen, setStatusConfirmOpen] = useState(false);

  if (!id) {
    return (
      <div className={styles.page}>
        <Alert tone="error" title="Admin tidak ditemukan">
          <p>Alamat halaman tidak memuat ID admin yang valid.</p>
        </Alert>
        <Link to="/super-admin/admins" className={styles.backLink}>
          Kembali ke daftar admin
        </Link>
      </div>
    );
  }

  if (detailQuery.isPending) {
    return (
      <div className={styles.page}>
        <Skeleton width="9rem" height="0.85rem" />
        <div className={styles.loadingHeader}>
          <Skeleton width="4.5rem" height="4.5rem" />
          <div className={styles.loadingCopy}>
            <Skeleton width="16rem" height="1.9rem" />
            <Skeleton width="12rem" height="0.9rem" />
          </div>
        </div>
        <div className={styles.loadingPanel}>
          <Skeleton width="30%" height="1rem" />
          <Skeleton width="100%" height="0.9rem" />
          <Skeleton width="100%" height="0.9rem" />
          <Skeleton width="80%" height="0.9rem" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className={styles.page}>
        <Alert tone="error" title="Gagal memuat data admin">
          <p>{getErrorMessage(detailQuery.error)}</p>
          <Button
            variant="secondary"
            onClick={() => void detailQuery.refetch()}
            disabled={detailQuery.isFetching}
          >
            {detailQuery.isFetching ? "Memuat ulang…" : "Coba lagi"}
          </Button>
        </Alert>
        <Link to="/super-admin/admins" className={styles.backLink}>
          Kembali ke daftar admin
        </Link>
      </div>
    );
  }

  const admin = detailQuery.data;

  const handleEdit = async (values: AdminAccountInput) => {
    try {
      await saveAdmin.mutateAsync({ id: admin.id, values });
      setEditOpen(false);
    } catch {
      // The mutation already shows the error; keep the modal open for a retry.
    }
  };

  const handleStatusChange = async () => {
    try {
      await toggleStatus.mutateAsync({
        id: admin.id,
        isActive: !admin.isActive,
      });
      setStatusConfirmOpen(false);
    } catch {
      // Keep the dialog open so the action can be retried.
    }
  };

  return (
    <div className={styles.page}>
      <Link to="/super-admin/admins" className={styles.backLink}>
        <span aria-hidden="true">←</span> Daftar admin
      </Link>

      <header className={styles.header}>
        <div className={styles.identity}>
          <Avatar name={admin.fullName} size="lg" />
          <div className={styles.identityCopy}>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{admin.fullName}</h1>
              <Badge tone={admin.isActive ? "green" : "neutral"}>
                {admin.isActive ? "Aktif" : "Nonaktif"}
              </Badge>
            </div>
            <p className={styles.email}>{admin.email}</p>
            <div className={styles.metaRow}>
              <Badge tone="neutral">{ROLE_LABELS[admin.role]}</Badge>
              <span>{admin.shift ? `Shift ${admin.shift}` : "Shift belum diatur"}</span>
            </div>
          </div>
        </div>

        <div className={styles.headerActions}>
          <Button
            variant="secondary"
            onClick={() => {
              saveAdmin.reset();
              setEditOpen(true);
            }}
          >
            Ubah data
          </Button>
          <Button
            variant={admin.isActive ? "danger" : "primary"}
            onClick={() => setStatusConfirmOpen(true)}
          >
            {admin.isActive ? "Nonaktifkan akun" : "Aktifkan akun"}
          </Button>
        </div>
      </header>

      <section className={styles.stats} aria-label="Ringkasan admin">
        <div className={styles.stat}>
          <p className={styles.statLabel}>Aksi hari ini</p>
          <strong className={styles.statValue}>{admin.actionsToday}</strong>
          <span className={styles.statHint}>Tercatat di audit log</span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Terakhir masuk</p>
          <strong className={styles.statValueSmall}>
            {admin.lastLoginAt
              ? formatDateTimeId(admin.lastLoginAt)
              : "Belum pernah"}
          </strong>
          <span className={styles.statHint}>
            {admin.isActive ? "Akun bisa mengakses konsol" : "Akses sedang ditutup"}
          </span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Dibuat pada</p>
          <strong className={styles.statValueSmall}>
            {formatDateTimeId(admin.createdAt)}
          </strong>
          <span className={styles.statHint}>
            Oleh {admin.createdByName ?? "sistem"}
          </span>
        </div>
      </section>

      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>Informasi akun</h2>
            <p className={styles.panelLead}>
              Data ini dipakai admin untuk masuk ke konsol dan tercatat pada
              audit log.
            </p>
          </div>
        </header>

        <dl className={styles.infoGrid}>
          <InfoRow label="Nama lengkap" value={admin.fullName} />
          <InfoRow label="Email" value={admin.email} />
          <InfoRow label="Peran" value={ROLE_LABELS[admin.role]} />
          <InfoRow label="Shift" value={admin.shift ?? "Belum diatur"} />
          <InfoRow
            label="Status"
            value={
              <Badge tone={admin.isActive ? "green" : "neutral"}>
                {admin.isActive ? "Aktif" : "Nonaktif"}
              </Badge>
            }
          />
          <InfoRow
            label="Dibuat oleh"
            value={admin.createdByName ?? "Sistem"}
          />
          <InfoRow
            label="Dibuat pada"
            value={formatDateTimeId(admin.createdAt)}
          />
          <InfoRow
            label="Terakhir diperbarui"
            value={formatDateTimeId(admin.updatedAt)}
          />
        </dl>
      </section>

      <section className={styles.panel}>
        <header className={styles.panelHeader}>
          <div>
            <h2 className={styles.panelTitle}>Akses & keamanan</h2>
            <p className={styles.panelLead}>
              Nonaktifkan akun bila admin berhenti atau aksesnya perlu dicabut.
              Riwayat aktivitas tetap tersimpan.
            </p>
          </div>
        </header>

        <div className={styles.securityRow}>
          <div>
            <strong>Akses konsol admin</strong>
            <p>
              {admin.isActive
                ? "Akun ini bisa masuk ke konsol admin kapan saja."
                : "Akun ini tidak bisa masuk sampai diaktifkan kembali."}
            </p>
          </div>
          <Badge tone={admin.isActive ? "green" : "red"}>
            {admin.isActive ? "Terbuka" : "Ditutup"}
          </Badge>
        </div>
      </section>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title="Ubah data admin"
        description="Kosongkan kata sandi jika tidak ingin menggantinya."
        className={styles.dialog}
      >
        <AdminForm
          key={editOpen ? admin.updatedAt : "closed"}
          admin={admin}
          onSubmit={(values) => void handleEdit(values)}
          onCancel={() => setEditOpen(false)}
          isSubmitting={saveAdmin.isPending}
          formError={saveAdmin.isError ? getErrorMessage(saveAdmin.error) : null}
        />
      </Modal>

      <ConfirmDialog
        open={statusConfirmOpen}
        title={admin.isActive ? "Nonaktifkan akun?" : "Aktifkan akun kembali?"}
        description={
          admin.isActive
            ? `${admin.fullName} tidak akan bisa masuk ke konsol admin sampai diaktifkan kembali.`
            : `${admin.fullName} akan bisa masuk kembali ke konsol admin dengan kata sandinya saat ini.`
        }
        confirmLabel={admin.isActive ? "Nonaktifkan" : "Aktifkan"}
        tone={admin.isActive ? "danger" : "primary"}
        isLoading={toggleStatus.isPending}
        onConfirm={() => void handleStatusChange()}
        onClose={() => setStatusConfirmOpen(false)}
      />
    </div>
  );
}
