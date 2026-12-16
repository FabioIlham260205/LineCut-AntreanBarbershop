import { useDeferredValue, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import type { BadgeTone } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Pagination } from "@/components/ui/Pagination";
import { SearchInput } from "@/components/ui/SearchInput";
import { Select } from "@/components/ui/Select";
import { DataTable } from "@/components/ui/Table";
import type { DataTableColumn } from "@/components/ui/Table";
import { PageHeader } from "@/components/shared/PageHeader";
import { getErrorMessage } from "@/lib/api/client";
import { formatDateTimeId } from "@/lib/date";
import type { AuditLogRow } from "@/types/audit";
import {
  AUDIT_CATEGORIES,
  AUDIT_CATEGORY_LABELS,
} from "@/types/monitoring";
import type { AuditCategory } from "@/types/monitoring";
import { useMonitoring } from "./hooks";
import styles from "./MonitoringPage.module.css";

const PAGE_SIZE = 20;

const CATEGORY_TONE: Record<AuditCategory, BadgeTone> = {
  ADMIN: "red",
  BARBER: "gold",
  BOOKING: "blue",
  NOTIFICATION: "green",
  QUEUE: "gold",
  SETTINGS: "neutral",
  STAFF: "neutral",
};

const CATEGORY_OPTIONS = [
  { value: "", label: "Semua kategori" },
  ...AUDIT_CATEGORIES.map((category) => ({
    value: category,
    label: AUDIT_CATEGORY_LABELS[category],
  })),
];

function categoryTone(category: string): BadgeTone {
  return AUDIT_CATEGORIES.includes(category as AuditCategory)
    ? CATEGORY_TONE[category as AuditCategory]
    : "neutral";
}

export default function MonitoringPage() {
  const [page, setPage] = useState(1);
  const [category, setCategory] = useState("");
  const [actor, setActor] = useState("");
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const deferredSearch = useDeferredValue(search);

  const rangeValid = !from || !to || from <= to;

  const query = useMonitoring(
    {
      page,
      pageSize: PAGE_SIZE,
      category: category || undefined,
      actor: actor.trim() || undefined,
      search: deferredSearch.trim() || undefined,
      from: from || undefined,
      to: to || undefined,
    },
    rangeValid,
  );

  const rows = query.data?.data ?? [];
  const meta = query.data?.meta;

  const resetFilters = () => {
    setCategory("");
    setActor("");
    setSearch("");
    setFrom("");
    setTo("");
    setPage(1);
  };

  const columns: DataTableColumn<AuditLogRow>[] = [
    {
      key: "time",
      header: "Waktu",
      width: "11rem",
      render: (row) => (
        <span className={styles.time}>{formatDateTimeId(row.createdAt)}</span>
      ),
    },
    {
      key: "actor",
      header: "Aktor",
      render: (row) => (
        <div className={styles.stack}>
          <strong>{row.actorName ?? "Sistem"}</strong>
          <span>{row.actorType}</span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori",
      width: "8rem",
      render: (row) => (
        <Badge tone={categoryTone(row.category)}>
          {AUDIT_CATEGORY_LABELS[row.category as AuditCategory] ?? row.category}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      width: "8rem",
      render: (row) => <span className={styles.action}>{row.action}</span>,
    },
    {
      key: "description",
      header: "Deskripsi",
      render: (row) => (
        <span className={styles.description}>
          {row.description ?? "—"}
        </span>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Konsol Super Admin"
        title="Monitoring Sistem"
        description="Telusuri jejak audit seluruh aktivitas admin, booking, antrean, dan pengaturan."
        action={
          <Button variant="secondary" onClick={resetFilters}>
            Reset filter
          </Button>
        }
      />

      <Card className={styles.filters}>
        <SearchInput
          label="Cari aktivitas"
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Cari aksi atau deskripsi…"
        />
        <Select
          label="Kategori"
          value={category}
          options={CATEGORY_OPTIONS}
          onChange={(event) => {
            setCategory(event.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Aktor"
          value={actor}
          placeholder="Nama pelaku"
          onChange={(event) => {
            setActor(event.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Dari tanggal"
          type="date"
          value={from}
          max={to || undefined}
          onChange={(event) => {
            setFrom(event.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Sampai tanggal"
          type="date"
          value={to}
          min={from || undefined}
          onChange={(event) => {
            setTo(event.target.value);
            setPage(1);
          }}
        />
      </Card>

      {!rangeValid ? (
        <Alert tone="warning" title="Rentang tanggal belum valid">
          <p>Tanggal awal harus sama atau lebih awal dari tanggal akhir.</p>
        </Alert>
      ) : null}

      {query.isError ? (
        <Alert tone="error" title="Gagal memuat audit log">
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

      <Card className={styles.panel}>
        <DataTable
          columns={columns}
          rows={rows}
          rowKey={(row) => row.id}
          isLoading={query.isPending}
          emptyTitle="Tidak ada aktivitas"
          emptyDescription="Coba ubah filter kategori, aktor, atau rentang tanggal."
        />

        {meta ? (
          <Pagination
            className={styles.pagination}
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            pageSize={meta.pageSize}
            onChange={setPage}
            disabled={query.isFetching}
          />
        ) : null}
      </Card>
    </div>
  );
}
