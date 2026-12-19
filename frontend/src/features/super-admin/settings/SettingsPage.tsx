import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { getErrorMessage } from "@/lib/api/client";
import type { SettingsMap } from "@/types/settings";
import { useSaveSettings, useSettings } from "../hooks/useSuperAdmin";
import { SettingsForm } from "./SettingsForm";
import styles from "./SettingsPage.module.css";

export default function SettingsPage() {
  const settingsQuery = useSettings();
  const saveSettings = useSaveSettings();

  const handleSave = async (values: SettingsMap) => {
    await saveSettings.mutateAsync(values);
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Konsol Super Admin</p>
          <h1 className={styles.title}>Pengaturan</h1>
          <p className={styles.lead}>
            Atur identitas barbershop, jam operasional, aturan antrean, dan
            preferensi notifikasi yang dipakai seluruh konsol.
          </p>
        </div>
      </header>

      {settingsQuery.isError ? (
        <Alert tone="error" title="Gagal memuat pengaturan">
          <p>{getErrorMessage(settingsQuery.error)}</p>
          <Button
            variant="secondary"
            onClick={() => void settingsQuery.refetch()}
            disabled={settingsQuery.isFetching}
          >
            {settingsQuery.isFetching ? "Memuat ulang…" : "Coba lagi"}
          </Button>
        </Alert>
      ) : null}

      {settingsQuery.isPending ? (
        <div className={styles.loading} aria-hidden="true">
          <div className={styles.loadingPanel}>
            <Skeleton width="30%" height="1.1rem" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="2.75rem" />
          </div>
          <div className={styles.loadingPanel}>
            <Skeleton width="38%" height="1.1rem" />
            <Skeleton width="100%" height="2.75rem" />
            <Skeleton width="100%" height="2.75rem" />
          </div>
        </div>
      ) : null}

      {settingsQuery.data ? (
        <SettingsForm
          settings={settingsQuery.data}
          onSubmit={handleSave}
          isSubmitting={saveSettings.isPending}
          errorMessage={
            saveSettings.isError ? getErrorMessage(saveSettings.error) : null
          }
        />
      ) : null}
    </div>
  );
}
