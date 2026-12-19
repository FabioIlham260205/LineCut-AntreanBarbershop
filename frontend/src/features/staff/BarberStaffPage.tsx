import { useMemo, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DataTable } from "@/components/ui/Table";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { SearchInput } from "@/components/ui/SearchInput";
import { Tabs } from "@/components/ui/Tabs";
import { getErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth";
import { formatDateTimeId } from "@/lib/date";
import type {
  AdminBarber,
  BarberInput,
  BarberScheduleEntry,
  StaffInput,
  StaffMember,
} from "@/types/admin";
import { SCHEDULE_DAYS } from "@/types/admin";
import { BarberForm } from "./components/BarberForm";
import { StaffForm } from "./components/StaffForm";
import {
  useBarbers,
  useSaveBarber,
  useSaveStaff,
  useStaffMembers,
  useToggleBarberActive,
  useToggleStaffActive,
} from "./hooks/useStaff";
import styles from "./BarberStaffPage.module.css";

type TabValue = "barbers" | "staff";

type BarberModalState =
  | { mode: "create" }
  | { mode: "edit"; barber: AdminBarber }
  | null;

type StaffModalState = { mode: "create" } | { mode: "edit"; member: StaffMember } | null;

type PendingToggle =
  | { kind: "barber"; barber: AdminBarber }
  | { kind: "staff"; member: StaffMember }
  | null;

const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;

/** Compresses consecutive working days so the table cell stays readable. */
function labelDays(days: number[]): string {
  const dayOrder = SCHEDULE_DAYS as readonly number[];
  const sorted = [...days].sort(
    (left, right) => dayOrder.indexOf(left) - dayOrder.indexOf(right),
  );
  const runs: number[][] = [];

  for (const day of sorted) {
    const lastRun = runs[runs.length - 1];
    const previous = lastRun?.[lastRun.length - 1];

    if (
      lastRun &&
      previous !== undefined &&
      dayOrder.indexOf(day) === dayOrder.indexOf(previous) + 1
    ) {
      lastRun.push(day);
    } else {
      runs.push([day]);
    }
  }

  return runs
    .map((run) =>
      run.length >= 3
        ? `${DAY_SHORT[run[0]]}–${DAY_SHORT[run[run.length - 1]]}`
        : run.map((day) => DAY_SHORT[day]).join(", "),
    )
    .join(", ");
}

function formatSchedule(schedule: BarberScheduleEntry[]): string {
  if (schedule.length === 0) return "Ikuti jam operasional";

  const groups = new Map<string, number[]>();

  for (const entry of schedule) {
    const range = `${entry.start}–${entry.end}`;
    groups.set(range, [...(groups.get(range) ?? []), entry.day]);
  }

  return [...groups.entries()]
    .map(([range, days]) => `${labelDays(days)} ${range}`)
    .join(" · ");
}

function matchesSearch(term: string, values: Array<string | number | null | undefined>): boolean {
  if (!term) return true;
  return values
    .filter((value) => value !== null && value !== undefined && value !== "")
    .join(" ")
    .toLowerCase()
    .includes(term);
}

export default function BarberStaffPage() {
  const { role } = useAuth();
  const readOnly = role === "STAFF";

  const barbersQuery = useBarbers();
  const staffQuery = useStaffMembers();
  const saveBarber = useSaveBarber();
  const saveStaff = useSaveStaff();
  const toggleBarber = useToggleBarberActive();
  const toggleStaff = useToggleStaffActive();

  const [tab, setTab] = useState<TabValue>("barbers");
  const [search, setSearch] = useState("");
  const [barberModal, setBarberModal] = useState<BarberModalState>(null);
  const [staffModal, setStaffModal] = useState<StaffModalState>(null);
  const [pendingToggle, setPendingToggle] = useState<PendingToggle>(null);

  const barbers = barbersQuery.data ?? [];
  const staffMembers = staffQuery.data ?? [];

  const term = search.trim().toLowerCase();

  const filteredBarbers = useMemo(() => {
    const rows = barbersQuery.data ?? [];

    return rows.filter((barber) =>
      matchesSearch(term, [
        barber.name,
        barber.specialty,
        barber.chairNumber ? `kursi ${barber.chairNumber}` : null,
      ]),
    );
  }, [barbersQuery.data, term]);

  const filteredStaff = useMemo(() => {
    const rows = staffQuery.data ?? [];

    return rows.filter((member) =>
      matchesSearch(term, [member.fullName, member.email, member.shift]),
    );
  }, [staffQuery.data, term]);

  const activeBarbers = barbers.filter((barber) => barber.isActive).length;
  const staffOnly = staffMembers.filter((member) => member.role === "STAFF");
  const admins = staffMembers.filter((member) => member.role === "ADMIN");
  const activeStaff = staffOnly.filter((member) => member.isActive).length;

  const openBarberCreate = () => {
    saveBarber.reset();
    setBarberModal({ mode: "create" });
  };

  const openStaffCreate = () => {
    saveStaff.reset();
    setStaffModal({ mode: "create" });
  };

  const handleAdd = () => {
    if (tab === "barbers") {
      openBarberCreate();
    } else {
      openStaffCreate();
    }
  };

  const handleBarberSubmit = async (values: BarberInput) => {
    try {
      await saveBarber.mutateAsync({
        id: barberModal?.mode === "edit" ? barberModal.barber.id : undefined,
        values,
      });
      setBarberModal(null);
    } catch {
      // useSaveBarber already surfaces the error as a toast; keep the modal open.
    }
  };

  const handleStaffSubmit = async (values: StaffInput) => {
    try {
      await saveStaff.mutateAsync({
        id: staffModal?.mode === "edit" ? staffModal.member.id : undefined,
        values,
      });
      setStaffModal(null);
    } catch {
      // useSaveStaff already surfaces the error as a toast; keep the modal open.
    }
  };

  const confirmToggle = async () => {
    if (!pendingToggle) return;

    try {
      if (pendingToggle.kind === "barber") {
        await toggleBarber.mutateAsync({
          id: pendingToggle.barber.id,
          isActive: !pendingToggle.barber.isActive,
        });
      } else {
        await toggleStaff.mutateAsync({
          id: pendingToggle.member.id,
          isActive: !pendingToggle.member.isActive,
        });
      }
      setPendingToggle(null);
    } catch {
      // The mutations already toast failures; the dialog stays for a retry.
    }
  };

  const toggleTarget = (() => {
    if (!pendingToggle) return null;
    const active =
      pendingToggle.kind === "barber"
        ? pendingToggle.barber.isActive
        : pendingToggle.member.isActive;
    const name =
      pendingToggle.kind === "barber"
        ? pendingToggle.barber.name
        : pendingToggle.member.fullName;

    return { active, name };
  })();

  const barberColumns = [
    {
      key: "barber",
      header: "Barber",
      render: (barber: AdminBarber) => (
        <div className={styles.identity}>
          <Avatar name={barber.name} src={barber.photoUrl} size="md" />
          <div className={styles.identityCopy}>
            <strong>{barber.name}</strong>
            <span>
              {barber.specialty ?? "Belum ada spesialisasi"}
              {barber.leaveStart && barber.leaveEnd
                ? ` · Cuti ${barber.leaveStart} s/d ${barber.leaveEnd}`
                : ""}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "chair",
      header: "Kursi",
      align: "center" as const,
      width: "5rem",
      render: (barber: AdminBarber) =>
        barber.chairNumber ? `#${barber.chairNumber}` : "-",
    },
    {
      key: "rating",
      header: "Rating",
      width: "6rem",
      render: (barber: AdminBarber) => (
        <span className={styles.rating}>
          <span className={styles.star} aria-hidden="true">
            ★
          </span>
          {barber.rating.toFixed(1)}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal",
      render: (barber: AdminBarber) => (
        <span className={styles.schedule}>{formatSchedule(barber.schedule)}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (barber: AdminBarber) => (
        <Badge tone={barber.isActive ? "green" : "neutral"}>
          {barber.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right" as const,
      width: "4rem",
      render: (barber: AdminBarber) =>
        readOnly ? null : (
          <Dropdown
            label={`Aksi untuk ${barber.name}`}
            items={[
              {
                label: "Ubah data",
                onSelect: () => {
                  saveBarber.reset();
                  setBarberModal({ mode: "edit", barber });
                },
              },
              {
                label: barber.isActive ? "Nonaktifkan" : "Aktifkan",
                tone: barber.isActive ? "danger" : "default",
                onSelect: () => setPendingToggle({ kind: "barber", barber }),
              },
            ]}
          />
        ),
    },
  ];

  const staffColumns = [
    {
      key: "staff",
      header: "Staff",
      render: (member: StaffMember) => (
        <div className={styles.identity}>
          <Avatar name={member.fullName} size="md" />
          <div className={styles.identityCopy}>
            <strong>{member.fullName}</strong>
            <span>{member.email}</span>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      width: "7rem",
      render: (member: StaffMember) => (
        <Badge tone={member.role === "ADMIN" ? "gold" : "neutral"}>
          {member.role === "ADMIN" ? "Admin" : "Staff"}
        </Badge>
      ),
    },
    {
      key: "shift",
      header: "Shift",
      render: (member: StaffMember) => (
        <span className={styles.schedule}>{member.shift ?? "-"}</span>
      ),
    },
    {
      key: "lastLogin",
      header: "Terakhir masuk",
      render: (member: StaffMember) => (
        <span className={styles.schedule}>
          {member.lastLoginAt ? formatDateTimeId(member.lastLoginAt) : "Belum pernah"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (member: StaffMember) => (
        <Badge tone={member.isActive ? "green" : "neutral"}>
          {member.isActive ? "Aktif" : "Nonaktif"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "",
      align: "right" as const,
      width: "10rem",
      render: (member: StaffMember) => {
        if (member.role === "ADMIN") {
          return <span className={styles.readOnly}>Dikelola Super Admin</span>;
        }

        if (readOnly) return null;

        return (
          <Dropdown
            label={`Aksi untuk ${member.fullName}`}
            items={[
              {
                label: "Ubah data",
                onSelect: () => {
                  saveStaff.reset();
                  setStaffModal({ mode: "edit", member });
                },
              },
              {
                label: member.isActive ? "Nonaktifkan" : "Aktifkan",
                tone: member.isActive ? "danger" : "default",
                onSelect: () => setPendingToggle({ kind: "staff", member }),
              },
            ]}
          />
        );
      },
    },
  ];

  const activeQuery = tab === "barbers" ? barbersQuery : staffQuery;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Manajemen tim</p>
          <h1 className={styles.title}>Barber &amp; Staff</h1>
          <p className={styles.lead}>
            Atur barber yang melayani pelanggan serta akun staff yang membantu operasional barbershop.
          </p>
        </div>

        {readOnly ? (
          <Badge tone="neutral">Akses lihat saja</Badge>
        ) : (
          <Button leftIcon={<span aria-hidden="true">+</span>} onClick={handleAdd}>
            {tab === "barbers" ? "Tambah barber" : "Tambah staff"}
          </Button>
        )}
      </header>

      <section className={styles.stats} aria-label="Ringkasan tim">
        <div className={styles.stat}>
          <p className={styles.statLabel}>Total barber</p>
          <strong className={styles.statValue}>
            {barbersQuery.isPending ? "-" : barbers.length}
          </strong>
          <span className={styles.statHint}>{activeBarbers} aktif</span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Staff operasional</p>
          <strong className={styles.statValue}>
            {staffQuery.isPending ? "-" : staffOnly.length}
          </strong>
          <span className={styles.statHint}>{activeStaff} aktif</span>
        </div>
        <div className={styles.stat}>
          <p className={styles.statLabel}>Akun admin</p>
          <strong className={styles.statValue}>
            {staffQuery.isPending ? "-" : admins.length}
          </strong>
          <span className={styles.statHint}>Dikelola Super Admin</span>
        </div>
      </section>

      <section className={styles.panel}>
        <div className={styles.toolbar}>
          <Tabs
            value={tab}
            onChange={(value) => {
              setTab(value as TabValue);
              setSearch("");
            }}
            ariaLabel="Pilih data barber atau staff"
            items={[
              { value: "barbers", label: "Barber", count: barbers.length },
              { value: "staff", label: "Staff", count: staffMembers.length },
            ]}
          />
          <SearchInput
            label={tab === "barbers" ? "Cari barber" : "Cari staff"}
            value={search}
            onChange={setSearch}
            placeholder={tab === "barbers" ? "Cari nama atau spesialisasi…" : "Cari nama atau email…"}
          />
        </div>

        {activeQuery.isError ? (
          <Alert tone="error" title="Gagal memuat data">
            <p>{getErrorMessage(activeQuery.error)}</p>
            <Button
              variant="secondary"
              onClick={() => void activeQuery.refetch()}
              disabled={activeQuery.isFetching}
            >
              {activeQuery.isFetching ? "Memuat ulang…" : "Coba lagi"}
            </Button>
          </Alert>
        ) : null}

        {tab === "barbers" ? (
          <DataTable
            columns={barberColumns}
            rows={filteredBarbers}
            rowKey={(barber) => barber.id}
            isLoading={barbersQuery.isPending}
            emptyTitle={term ? "Barber tidak ditemukan" : "Belum ada barber"}
            emptyDescription={
              term
                ? "Coba kata kunci lain atau kosongkan pencarian."
                : "Tambahkan barber pertama agar pelanggan bisa memilih saat booking."
            }
            emptyAction={
              !readOnly && !term ? (
                <Button onClick={openBarberCreate}>Tambah barber</Button>
              ) : undefined
            }
          />
        ) : (
          <DataTable
            columns={staffColumns}
            rows={filteredStaff}
            rowKey={(member) => member.id}
            isLoading={staffQuery.isPending}
            emptyTitle={term ? "Staff tidak ditemukan" : "Belum ada staff"}
            emptyDescription={
              term
                ? "Coba kata kunci lain atau kosongkan pencarian."
                : "Tambahkan akun staff untuk membantu operasional barbershop."
            }
            emptyAction={
              !readOnly && !term ? (
                <Button onClick={openStaffCreate}>Tambah staff</Button>
              ) : undefined
            }
          />
        )}
      </section>

      <Modal
        open={barberModal !== null}
        onClose={() => setBarberModal(null)}
        title={barberModal?.mode === "edit" ? "Ubah data barber" : "Tambah barber"}
        description="Data ini tampil di halaman pelanggan saat memilih barber."
        className={styles.wideDialog}
      >
        {barberModal ? (
          <BarberForm
            key={barberModal.mode === "edit" ? barberModal.barber.id : "new-barber"}
            barber={barberModal.mode === "edit" ? barberModal.barber : undefined}
            onSubmit={(values) => void handleBarberSubmit(values)}
            onCancel={() => setBarberModal(null)}
            isSubmitting={saveBarber.isPending}
            formError={saveBarber.isError ? getErrorMessage(saveBarber.error) : null}
          />
        ) : null}
      </Modal>

      <Modal
        open={staffModal !== null}
        onClose={() => setStaffModal(null)}
        title={staffModal?.mode === "edit" ? "Ubah data staff" : "Tambah staff"}
        description="Staff bisa membantu operasional tanpa harus memegang akun Admin."
        className={styles.wideDialog}
      >
        {staffModal ? (
          <StaffForm
            key={staffModal.mode === "edit" ? staffModal.member.id : "new-staff"}
            member={staffModal.mode === "edit" ? staffModal.member : undefined}
            onSubmit={(values) => void handleStaffSubmit(values)}
            onCancel={() => setStaffModal(null)}
            isSubmitting={saveStaff.isPending}
            formError={saveStaff.isError ? getErrorMessage(saveStaff.error) : null}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={pendingToggle !== null}
        title={toggleTarget?.active ? "Nonaktifkan akun?" : "Aktifkan kembali?"}
        description={
          toggleTarget
            ? toggleTarget.active
              ? `${toggleTarget.name} tidak akan muncul di halaman pelanggan sampai diaktifkan kembali.`
              : `${toggleTarget.name} akan bisa muncul kembali di halaman pelanggan dan menerima antrean.`
            : ""
        }
        confirmLabel={toggleTarget?.active ? "Nonaktifkan" : "Aktifkan"}
        tone={toggleTarget?.active ? "danger" : "primary"}
        isLoading={toggleBarber.isPending || toggleStaff.isPending}
        onConfirm={() => void confirmToggle()}
        onClose={() => setPendingToggle(null)}
      />
    </div>
  );
}
