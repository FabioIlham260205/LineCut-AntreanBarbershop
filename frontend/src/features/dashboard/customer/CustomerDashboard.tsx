import { useState } from "react";
import { Link } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { DataTable } from "@/components/ui/Table";
import { LinkButton } from "@/components/ui/LinkButton";
import { PageHeader } from "@/components/shared/PageHeader";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateId, formatTimeSlot, formatWait } from "@/lib/date";
import { useAuth } from "@/lib/auth";
import type { HistoryItem } from "@/features/customer-area/api";
import { useCustomerDashboard, useCustomerHistory, useCustomerProfile, useUpdateCustomerProfile } from "@/features/customer-area/hooks";
import styles from "./CustomerDashboard.module.css";

function statusTone(status: string): "gold" | "green" | "red" | "neutral" {
  if (["SELESAI", "TERKONFIRMASI"].includes(status)) return "green";
  if (["DIBATALKAN", "NO_SHOW"].includes(status)) return "red";
  if (["MENUNGGU", "DIPANGGIL", "DILAYANI", "MENUNGGU_KONFIRMASI", "CHECK_IN"].includes(status)) return "gold";
  return "neutral";
}

export default function CustomerDashboard() {
  const { customer } = useAuth();
  const dash = useCustomerDashboard();
  const profile = useCustomerProfile();
  const history = useCustomerHistory();
  const update = useUpdateCustomerProfile();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [hairNotes, setHairNotes] = useState("");
  const [editing, setEditing] = useState(false);

  const [saveError, setSaveError] = useState<string | null>(null);

  const p = profile.data ?? customer;

  function startEdit() {
    setSaveError(null);
    setName(p?.name ?? "");
    setEmail(p?.email ?? "");
    setHairNotes(p?.hairNotes ?? "");
    setEditing(true);
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    try {
      await update.mutateAsync({ name: name.trim(), email: email.trim() || undefined, hairNotes: hairNotes.trim() || null });
      setEditing(false);
    } catch (error) {
      setSaveError(getErrorMessage(error, "Gagal menyimpan perubahan profil."));
    }
  }


  const columns = [
    { key: "date", header: "Tanggal", render: (r: HistoryItem) => <span>{new Date(r.date).toLocaleDateString("id-ID")}</span> },
    { key: "code", header: "Kode", render: (r: HistoryItem) => <strong>{r.code}</strong> },
    { key: "service", header: "Layanan", render: (r: HistoryItem) => <span>{r.serviceName}</span> },
    { key: "barber", header: "Barber", render: (r: HistoryItem) => <span>{r.barberName ?? "-"}</span> },
    { key: "type", header: "Tipe", render: (r: HistoryItem) => <span>{r.type}</span> },
    { key: "status", header: "Status", render: (r: HistoryItem) => <Badge tone={statusTone(r.status)}>{r.status}</Badge> },
    { key: "price", header: "Harga", render: (r: HistoryItem) => <span>{r.price != null ? `Rp ${r.price.toLocaleString("id-ID")}` : "-"}</span> },
  ];

  return (
    <div className={`container page ${styles.page}`}>
      <PageHeader eyebrow="Akun saya" title="Dashboard pelanggan" description="Lihat profil, booking aktif, dan riwayat kunjunganmu." action={<LinkButton to="/booking">Booking baru</LinkButton>} />

      <div className={styles.grid}>
        <Card className={styles.card}>
          <div className={styles.cardHead}>
            <div>
              <p className={styles.label}>Profil</p>
              <h2 className={styles.cardTitle}>{p?.name ?? "Pelanggan"}</h2>
              <p className={styles.muted}>{p?.phone ?? "-"}{p?.email ? ` · ${p.email}` : ""}</p>
            </div>
            {!editing ? <Button variant="secondary" onClick={startEdit}>Ubah profil</Button> : null}
          </div>

          {profile.isLoading && !p ? <Skeleton width="100%" height="5rem" /> : null}
          {profile.isError ? <Alert tone="error" title="Gagal memuat profil">{getErrorMessage(profile.error)}</Alert> : null}

          {editing ? (
            <form className={styles.form} onSubmit={onSave}>
              <Input label="Nama" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input label="Catatan rambut (opsional)" value={hairNotes} onChange={(e) => setHairNotes(e.target.value)} placeholder="Contoh: suka fade tipis" />
              {saveError ? <Alert tone="error" title="Gagal menyimpan profil">{saveError}</Alert> : null}
              <div className={styles.formActions}>
                <Button type="submit" isLoading={update.isPending}>Simpan</Button>
                <Button type="button" variant="secondary" onClick={() => setEditing(false)} disabled={update.isPending}>Batal</Button>
              </div>
            </form>
          ) : (
            <dl className={styles.details}>
              <div><dt>Catatan rambut</dt><dd>{p?.hairNotes || "-"}</dd></div>
              <div><dt>Terdaftar sejak</dt><dd>{p?.createdAt ? new Date(p.createdAt).toLocaleDateString("id-ID") : "-"}</dd></div>
            </dl>
          )}
        </Card>

        <div className={styles.stack}>
          <Card className={styles.card}>
            <p className={styles.label}>Antrean aktif</p>
            {dash.isLoading ? <Skeleton width="100%" height="4rem" /> : dash.data?.activeQueue ? (
              <div className={styles.activeBox}>
                <div className={styles.activeHead}>
                  <strong className={styles.big}>{dash.data.activeQueue.queueCode}</strong>
                  <Badge tone={statusTone(dash.data.activeQueue.status)}>{dash.data.activeQueue.status}</Badge>
                </div>
                <p className={styles.muted}>{dash.data.activeQueue.serviceName} · Posisi {dash.data.activeQueue.position}/{dash.data.activeQueue.total} · Estimasi {formatWait(dash.data.activeQueue.estimatedWaitMinutes)}</p>
                <Link className={styles.link} to={`/queue/${dash.data.activeQueue.queueCode}`}>Pantau antrean</Link>
              </div>
            ) : <p className={styles.muted}>Tidak ada antrean aktif.</p>}
          </Card>

          <Card className={styles.card}>
            <p className={styles.label}>Booking aktif</p>
            {dash.isLoading ? <Skeleton width="100%" height="4rem" /> : dash.data?.activeBooking ? (
              <div className={styles.activeBox}>
                <div className={styles.activeHead}>
                  <strong className={styles.big}>{dash.data.activeBooking.bookingCode}</strong>
                  <Badge tone={statusTone(dash.data.activeBooking.status)}>{dash.data.activeBooking.status}</Badge>
                </div>
                <p className={styles.muted}>{dash.data.activeBooking.serviceName}{dash.data.activeBooking.barber?.name ? ` · ${dash.data.activeBooking.barber.name}` : ""}</p>
                <p className={styles.muted}>{formatDateId(dash.data.activeBooking.startAt.slice(0,10))} · {formatTimeSlot(dash.data.activeBooking.startAt.slice(11,16))}</p>
                <Link className={styles.link} to={`/booking/${dash.data.activeBooking.bookingCode}`}>Lihat detail</Link>
              </div>
            ) : <p className={styles.muted}>Tidak ada booking aktif.</p>}
          </Card>
        </div>
      </div>

      <Card className={styles.card}>
        <div className={styles.cardHead}>
          <div>
            <p className={styles.label}>Riwayat</p>
            <h2 className={styles.cardTitle}>Riwayat kunjungan</h2>
          </div>
        </div>
        {history.isError ? <Alert tone="error" title="Gagal memuat riwayat">{getErrorMessage(history.error)}</Alert> : null}
        <DataTable columns={columns} rows={history.data ?? []} rowKey={(r) => `${r.kind}-${r.code}-${r.date}`} isLoading={history.isPending} caption="Riwayat kunjungan" emptyTitle="Belum ada riwayat" emptyDescription="Riwayat booking dan antreanmu akan muncul di sini." emptyHeadingLevel="h3" />
      </Card>
    </div>
  );
}
