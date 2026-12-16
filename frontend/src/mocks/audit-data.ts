import type { AuditLogRow } from "@/types/audit";

const NOW = Date.now();

function isoMinutesAgo(minutes: number): string {
  return new Date(NOW - minutes * 60_000).toISOString();
}

function jakartaDate(isoTimestamp: string): string {
  return new Date(isoTimestamp).toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
}

function row(
  id: string,
  input: Omit<AuditLogRow, "id" | "createdAt" | "oldValues" | "newValues"> & {
    minutesAgo: number;
  },
): AuditLogRow {
  const { minutesAgo, ...rest } = input;
  return {
    id,
    ...rest,
    oldValues: null,
    newValues: null,
    createdAt: isoMinutesAgo(minutesAgo),
  };
}

/** Most recent audit events, already ordered newest first. */
export const mockAuditLogs: AuditLogRow[] = [
  row("f0000000-0000-4000-8000-000000000001", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000002",
    actorName: "Andi Pratama",
    category: "QUEUE",
    action: "CALL",
    entityType: "queue",
    entityId: "e0000000-0000-4000-8000-000000000009",
    description: "Memanggil antrean A-009 ke barber Reza Mahendra.",
    minutesAgo: 6,
  }),
  row("f0000000-0000-4000-8000-000000000002", {
    actorType: "SYSTEM",
    actorId: null,
    actorName: "Sistem",
    category: "NOTIFICATION",
    action: "SEND",
    entityType: "notification",
    entityId: null,
    description: "Mengirim notifikasi 10 menit untuk antrean A-010.",
    minutesAgo: 12,
  }),
  row("f0000000-0000-4000-8000-000000000003", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000002",
    actorName: "Andi Pratama",
    category: "QUEUE",
    action: "START",
    entityType: "queue",
    entityId: "e0000000-0000-4000-8000-000000000008",
    description: "Mulai melayani antrean A-008.",
    minutesAgo: 18,
  }),
  row("f0000000-0000-4000-8000-000000000004", {
    actorType: "CUSTOMER",
    actorId: "c1000000-0000-4000-8000-000000000012",
    actorName: "Siti Aisyah",
    category: "QUEUE",
    action: "CREATE",
    entityType: "queue",
    entityId: "e0000000-0000-4000-8000-000000000012",
    description: "Antrean A-012 dibuat dari walk-in.",
    minutesAgo: 24,
  }),
  row("f0000000-0000-4000-8000-000000000005", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000003",
    actorName: "Nadia Kusuma",
    category: "BOOKING",
    action: "CONFIRM",
    entityType: "booking",
    entityId: null,
    description: "Mengonfirmasi booking LC-2026-014.",
    minutesAgo: 31,
  }),
  row("f0000000-0000-4000-8000-000000000006", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000002",
    actorName: "Andi Pratama",
    category: "QUEUE",
    action: "FINISH",
    entityType: "queue",
    entityId: "e0000000-0000-4000-8000-000000000007",
    description: "Menyelesaikan layanan antrean A-007.",
    minutesAgo: 47,
  }),
  row("f0000000-0000-4000-8000-000000000007", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000001",
    actorName: "Hendrawan Wijaya",
    category: "STAFF",
    action: "CREATE",
    entityType: "staff",
    entityId: "a0000000-0000-4000-8000-000000000005",
    description: "Menambahkan staff Bayu Saputra.",
    minutesAgo: 68,
  }),
  row("f0000000-0000-4000-8000-000000000008", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000001",
    actorName: "Hendrawan Wijaya",
    category: "SETTINGS",
    action: "UPDATE",
    entityType: "system_setting",
    entityId: null,
    description: "Memperbarui pengaturan queue_rules.",
    minutesAgo: 95,
  }),
  row("f0000000-0000-4000-8000-000000000009", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000003",
    actorName: "Nadia Kusuma",
    category: "BARBER",
    action: "UPDATE",
    entityType: "barber",
    entityId: "b0000000-0000-4000-8000-000000000003",
    description: "Memperbarui jadwal Bagas Saputra.",
    minutesAgo: 132,
  }),
  row("f0000000-0000-4000-8000-000000000010", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000001",
    actorName: "Hendrawan Wijaya",
    category: "ADMIN",
    action: "DEACTIVATE",
    entityType: "profile",
    entityId: "a0000000-0000-4000-8000-000000000004",
    description: "Menonaktifkan akun staff Rina Lestari.",
    minutesAgo: 168,
  }),
  row("f0000000-0000-4000-8000-000000000011", {
    actorType: "SYSTEM",
    actorId: null,
    actorName: "Sistem",
    category: "QUEUE",
    action: "NO_SHOW",
    entityType: "queue",
    entityId: "e0000000-0000-4000-8000-000000000006",
    description: "Menandai antrean A-006 tidak hadir.",
    minutesAgo: 205,
  }),
  row("f0000000-0000-4000-8000-000000000012", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000002",
    actorName: "Andi Pratama",
    category: "BOOKING",
    action: "CANCEL",
    entityType: "booking",
    entityId: null,
    description: "Membatalkan booking LC-2026-011.",
    minutesAgo: 240,
  }),
  row("f0000000-0000-4000-8000-000000000013", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000003",
    actorName: "Nadia Kusuma",
    category: "NOTIFICATION",
    action: "RESEND",
    entityType: "notification",
    entityId: null,
    description: "Mengirim ulang notifikasi konfirmasi booking.",
    minutesAgo: 310,
  }),
  row("f0000000-0000-4000-8000-000000000014", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000001",
    actorName: "Hendrawan Wijaya",
    category: "ADMIN",
    action: "CREATE",
    entityType: "profile",
    entityId: "a0000000-0000-4000-8000-000000000010",
    description: "Menambahkan admin baru Dewi Anggraini.",
    minutesAgo: 1_450,
  }),
  row("f0000000-0000-4000-8000-000000000015", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000002",
    actorName: "Andi Pratama",
    category: "STAFF",
    action: "UPDATE",
    entityType: "staff",
    entityId: "a0000000-0000-4000-8000-000000000005",
    description: "Mengubah shift Bayu Saputra.",
    minutesAgo: 2_880,
  }),
  row("f0000000-0000-4000-8000-000000000016", {
    actorType: "PROFILE",
    actorId: "a0000000-0000-4000-8000-000000000001",
    actorName: "Hendrawan Wijaya",
    category: "SETTINGS",
    action: "UPDATE",
    entityType: "system_setting",
    entityId: null,
    description: "Memperbarui jam operasional akhir pekan.",
    minutesAgo: 4_320,
  }),
];

export interface AuditFilter {
  category?: string;
  actor?: string;
  search?: string;
  from?: string;
  to?: string;
}

export function listMockAuditLogs(filter: AuditFilter = {}): AuditLogRow[] {
  const term = filter.search?.trim().toLowerCase();
  const actor = filter.actor?.trim().toLowerCase();

  return mockAuditLogs
    .filter((row) => !filter.category || row.category === filter.category)
    .filter(
      (row) => !actor || (row.actorName ?? "").toLowerCase().includes(actor),
    )
    .filter(
      (row) =>
        !term ||
        `${row.action} ${row.description ?? ""}`.toLowerCase().includes(term),
    )
    .filter((row) => !filter.from || jakartaDate(row.createdAt) >= filter.from)
    .filter((row) => !filter.to || jakartaDate(row.createdAt) <= filter.to)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}
