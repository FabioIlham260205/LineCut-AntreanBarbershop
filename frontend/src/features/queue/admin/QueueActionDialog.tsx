import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { ButtonVariant } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { useBarbers } from "@/features/staff/hooks/useStaff";
import type {
  AdminQueueAction,
  AdminQueueActionInput,
  AdminQueueRecord,
} from "@/types/admin-queue";
import styles from "./QueueActionDialog.module.css";

interface QueueActionDialogProps {
  open: boolean;
  queue: AdminQueueRecord | null;
  action: AdminQueueAction | null;
  isPending: boolean;
  onConfirm: (input: AdminQueueActionInput) => void;
  onClose: () => void;
}

interface ActionCopy {
  title: string;
  description: string;
  confirm: string;
  tone: ButtonVariant;
}

function copyFor(action: AdminQueueAction, queue: AdminQueueRecord): ActionCopy {
  const code = queue.queueCode;

  switch (action) {
    case "call":
      return {
        title: "Panggil antrean?",
        description: `Antrean ${code} akan dipanggil. Pilih barber yang akan melayani bila belum ditentukan.`,
        confirm: "Panggil antrean",
        tone: "primary",
      };
    case "start":
      return {
        title: "Mulai layani antrean?",
        description: `Antrean ${code} akan berubah menjadi sedang dilayani.`,
        confirm: "Mulai layani",
        tone: "primary",
      };
    case "finish":
      return {
        title: "Selesaikan antrean?",
        description: `Layanan untuk antrean ${code} akan ditandai selesai.`,
        confirm: "Selesaikan",
        tone: "primary",
      };
    case "no-show":
      return {
        title: "Tandai no-show?",
        description: `Antrean ${code} akan ditandai tidak hadir dan tidak bisa dilayani lagi.`,
        confirm: "Tandai no-show",
        tone: "danger",
      };
    case "cancel":
      return {
        title: "Batalkan antrean?",
        description: `Antrean ${code} akan dibatalkan. Pelanggan akan menerima notifikasi pembatalan.`,
        confirm: "Batalkan antrean",
        tone: "danger",
      };
    case "notify":
      return {
        title: "Kirim notifikasi 10 menit?",
        description: `Pelanggan antrean ${code} akan menerima pengingat bahwa gilirannya makin dekat.`,
        confirm: "Kirim notifikasi",
        tone: "primary",
      };
  }
}

export function QueueActionDialog({
  open,
  queue,
  action,
  isPending,
  onConfirm,
  onClose,
}: QueueActionDialogProps) {
  const [barberId, setBarberId] = useState("");
  const [reason, setReason] = useState("");
  const barbersQuery = useBarbers();

  useEffect(() => {
    setBarberId(queue?.barberId ?? "");
    setReason("");
  }, [queue?.id, queue?.barberId, action]);

  if (!queue || !action) {
    return null;
  }

  const copy = copyFor(action, queue);
  const barberOptions = [
    { value: "", label: "Pilih barber" },
    ...(barbersQuery.data ?? [])
      .filter((barber) => barber.isActive)
      .map((barber) => ({
        value: barber.id,
        label: barber.chairNumber
          ? `${barber.name} · Kursi ${barber.chairNumber}`
          : barber.name,
      })),
  ];
  const canConfirm = action !== "call" || barberId !== "";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={copy.title}
      description={copy.description}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={isPending}>
            Kembali
          </Button>
          <Button
            variant={copy.tone}
            isLoading={isPending}
            disabled={!canConfirm}
            onClick={() =>
              onConfirm({
                barberId: action === "call" ? barberId : undefined,
                reason: action === "cancel" ? reason : undefined,
              })
            }
          >
            {copy.confirm}
          </Button>
        </>
      }
    >
      {action === "call" ? (
        <div className={styles.form}>
          <Select
            label="Barber"
            required
            value={barberId}
            options={barberOptions}
            onChange={(event) => setBarberId(event.target.value)}
            hint="Barber harus aktif dan belum melayani antrean lain."
          />
          {barbersQuery.isError ? (
            <p className={styles.error}>Gagal memuat daftar barber. Coba tutup lalu buka kembali.</p>
          ) : null}
        </div>
      ) : null}

      {action === "cancel" ? (
        <div className={styles.form}>
          <Textarea
            label="Alasan pembatalan (opsional)"
            value={reason}
            maxLength={300}
            rows={3}
            placeholder="Contoh: pelanggan tidak jadi datang."
            onChange={(event) => setReason(event.target.value)}
            hint="Alasan akan disimpan pada catatan antrean."
          />
        </div>
      ) : null}
    </Modal>
  );
}
