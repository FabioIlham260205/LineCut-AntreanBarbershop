import type {
  AdminBarber,
  AdminAccountInput,
  BarberInput,
  StaffInput,
  StaffMember,
  SuperAdminDetail,
  SuperAdminRow,
} from "@/types/admin";
import type { AdminLoginResult, AdminProfile, SessionUser } from "@/types/auth";
import type {
  AdminNotificationRow,
  AppNotification,
  NotificationStatus,
} from "@/types/notification";
import type { BarbershopPublic, SettingsMap } from "@/types/settings";

const NOW = Date.now();

function isoMinutesAgo(minutes: number): string {
  return new Date(NOW - minutes * 60_000).toISOString();
}

function isoDaysAgo(days: number, minutes = 0): string {
  return new Date(NOW - days * 86_400_000 - minutes * 60_000).toISOString();
}

function todayJakarta(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

interface MockProfileRecord extends AdminProfile {
  password: string | null;
}

const SUPER_ADMIN_ID = "a0000000-0000-4000-8000-000000000001";
const ADMIN_ANDI_ID = "a0000000-0000-4000-8000-000000000002";
const ADMIN_NADIA_ID = "a0000000-0000-4000-8000-000000000003";
const STAFF_RINA_ID = "a0000000-0000-4000-8000-000000000004";
const STAFF_BAYU_ID = "a0000000-0000-4000-8000-000000000005";

export const mockProfiles: MockProfileRecord[] = [
  {
    id: SUPER_ADMIN_ID,
    fullName: "Hendrawan Wijaya",
    email: "owner@linecut.id",
    role: "SUPER_ADMIN",
    shift: "Owner",
    isActive: true,
    lastLoginAt: isoMinutesAgo(35),
    leaveStart: null,
    leaveEnd: null,
    createdBy: null,
    createdAt: isoDaysAgo(180),
    updatedAt: isoDaysAgo(4),
    password: "Owner123!",
  },
  {
    id: ADMIN_ANDI_ID,
    fullName: "Andi Pratama",
    email: "andi.admin@linecut.id",
    role: "ADMIN",
    shift: "Pagi (10:00-17:00)",
    isActive: true,
    lastLoginAt: isoMinutesAgo(120),
    leaveStart: null,
    leaveEnd: null,
    createdBy: SUPER_ADMIN_ID,
    createdAt: isoDaysAgo(120),
    updatedAt: isoDaysAgo(7),
    password: "Admin123!",
  },
  {
    id: ADMIN_NADIA_ID,
    fullName: "Nadia Kusuma",
    email: "nadia.admin@linecut.id",
    role: "ADMIN",
    shift: "Sore (14:00-21:00)",
    isActive: true,
    lastLoginAt: isoDaysAgo(1, 20),
    leaveStart: null,
    leaveEnd: null,
    createdBy: SUPER_ADMIN_ID,
    createdAt: isoDaysAgo(96),
    updatedAt: isoDaysAgo(12),
    password: "Admin123!",
  },
  {
    id: STAFF_RINA_ID,
    fullName: "Rina Marlina",
    email: "rina.staff@linecut.id",
    role: "STAFF",
    shift: "Front Desk",
    isActive: true,
    lastLoginAt: isoDaysAgo(2),
    leaveStart: null,
    leaveEnd: null,
    createdBy: ADMIN_ANDI_ID,
    createdAt: isoDaysAgo(70),
    updatedAt: isoDaysAgo(10),
    password: "Admin123!",
  },
  {
    id: STAFF_BAYU_ID,
    fullName: "Bayu Saputra",
    email: "bayu.staff@linecut.id",
    role: "STAFF",
    shift: "Kebersihan & Persiapan",
    isActive: false,
    lastLoginAt: null,
    leaveStart: null,
    leaveEnd: null,
    createdBy: ADMIN_ANDI_ID,
    createdAt: isoDaysAgo(64),
    updatedAt: isoDaysAgo(20),
    password: null,
  },
];

// Mock session disimpan di sessionStorage supaya hard refresh tidak langsung logout.
const PROFILE_SESSION_KEY = "linecut.mock.profile";
const CUSTOMER_SESSION_KEY = "linecut.mock.customer";

function readSession(key: string): string | null {
  return typeof sessionStorage === "undefined" ? null : sessionStorage.getItem(key);
}

function writeSession(key: string, value: string | null): void {
  if (typeof sessionStorage === "undefined") return;
  if (value) sessionStorage.setItem(key, value);
  else sessionStorage.removeItem(key);
}

let sessionProfileId: string | null = readSession(PROFILE_SESSION_KEY);
let sessionCustomerId: string | null = readSession(CUSTOMER_SESSION_KEY);

interface MockCustomerRecord {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  isRegistered: boolean;
  hairNotes: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
  password: string | null;
}

export const mockCustomersAuth: MockCustomerRecord[] = [
  {
    id: "c0000000-0000-4000-8000-000000000001",
    name: "Rizky Pratama",
    phone: "081234567890",
    email: "rizky.pratama@email.com",
    isRegistered: true,
    hairNotes: null,
    lastLoginAt: isoMinutesAgo(60),
    createdAt: isoDaysAgo(30),
    updatedAt: isoDaysAgo(1),
    password: "Customer123!",
  },
];

function toCustomerSummary(c: MockCustomerRecord) {
  const { password: _p, ...rest } = c;
  return rest;
}

function toCustomerSessionUser(c: MockCustomerRecord) {
  return { sub: c.id, kind: "CUSTOMER" as const, role: "CUSTOMER" as const, name: c.name, email: c.email ?? "" };
}

export function loginMockCustomer(identifier: string, password: string) {
  const key = identifier.trim().toLowerCase();
  const customer = mockCustomersAuth.find((c) => (c.email?.toLowerCase() === key || c.phone === identifier.trim()) && c.isRegistered);
  if (!customer || !customer.password || customer.password !== password) return "INVALID_CREDENTIALS" as const;
  customer.lastLoginAt = new Date().toISOString();
  sessionCustomerId = customer.id;
  sessionProfileId = null;
  writeSession(CUSTOMER_SESSION_KEY, sessionCustomerId);
  writeSession(PROFILE_SESSION_KEY, null);
  return { customer: toCustomerSummary(customer), user: toCustomerSessionUser(customer) };
}

export function registerMockCustomer(input: { name: string; phone: string; email: string; password: string }) {
  const email = input.email.trim().toLowerCase();
  if (mockCustomersAuth.some((c) => c.email?.toLowerCase() === email)) return "EMAIL_USED" as const;
  if (mockCustomersAuth.some((c) => c.phone === input.phone.trim())) return "PHONE_USED" as const;
  const now = new Date().toISOString();
  const created: MockCustomerRecord = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    phone: input.phone.trim(),
    email,
    isRegistered: true,
    hairNotes: null,
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
    password: input.password,
  };
  mockCustomersAuth.push(created);
  sessionCustomerId = created.id;
  sessionProfileId = null;
  writeSession(CUSTOMER_SESSION_KEY, sessionCustomerId);
  writeSession(PROFILE_SESSION_KEY, null);
  return { customer: toCustomerSummary(created), user: toCustomerSessionUser(created) };
}

export function currentMockCustomer() {
  if (!sessionCustomerId) return null;
  const c = mockCustomersAuth.find((x) => x.id === sessionCustomerId);
  return c ? toCustomerSummary(c) : null;
}

export function logoutMockCustomer(): void {
  sessionCustomerId = null;
}

export function withoutPassword<T extends { password?: string | null }>(
  record: T,
): Omit<T, "password"> {
  const { password: _password, ...rest } = record;
  return rest;
}

export function profileById(id: string): MockProfileRecord | null {
  return mockProfiles.find((profile) => profile.id === id) ?? null;
}

function toSessionUser(profile: AdminProfile): SessionUser {
  return {
    sub: profile.id,
    kind: "PROFILE",
    role: profile.role,
    name: profile.fullName,
    email: profile.email,
  };
}

export type MockLoginFailure =
  | "INVALID_CREDENTIALS"
  | "ACCOUNT_INACTIVE"
  | "FORBIDDEN";

export function loginMockProfile(
  email: string,
  password: string,
): AdminLoginResult | MockLoginFailure {
  const profile = mockProfiles.find(
    (candidate) => candidate.email.toLowerCase() === email.trim().toLowerCase(),
  );

  if (!profile?.password || profile.password !== password) {
    return "INVALID_CREDENTIALS";
  }

  if (!profile.isActive) return "ACCOUNT_INACTIVE";

  // The real backend currently only admits ADMIN and SUPER_ADMIN to the admin
  // console. Mock mode also admits STAFF so the read-only staff view can be
  // demonstrated without a second backend.
  if (!["SUPER_ADMIN", "ADMIN", "STAFF"].includes(profile.role)) {
    return "FORBIDDEN";
  }

  profile.lastLoginAt = new Date().toISOString();
  sessionProfileId = profile.id;
  sessionCustomerId = null;
  writeSession(PROFILE_SESSION_KEY, sessionProfileId);
  writeSession(CUSTOMER_SESSION_KEY, null);

  return {
    profile: withoutPassword(profile),
    user: toSessionUser(profile),
  };
}

export function currentMockProfile(): AdminProfile | null {
  if (!sessionProfileId) return null;
  const profile = profileById(sessionProfileId);
  return profile ? withoutPassword(profile) : null;
}

export function logoutMockProfile(): void {
  sessionProfileId = null;
  sessionCustomerId = null;
  writeSession(PROFILE_SESSION_KEY, null);
  writeSession(CUSTOMER_SESSION_KEY, null);
}

// ---------------------------------------------------------------------------
// Barbers
// ---------------------------------------------------------------------------

export const mockBarbers: AdminBarber[] = [
  {
    id: "b0000000-0000-4000-8000-000000000001",
    name: "Dimas Pratama",
    specialty: "Senior Barber",
    photoUrl: null,
    chairNumber: 1,
    rating: 4.9,
    schedule: [3, 4, 5, 6, 0].map((day) => ({ day, start: "10:00", end: "19:00" })),
    leaveStart: null,
    leaveEnd: null,
    isActive: true,
    createdAt: isoDaysAgo(170),
    updatedAt: isoDaysAgo(5),
    completedThisMonth: 42,
  },
  {
    id: "b0000000-0000-4000-8000-000000000002",
    name: "Reza Mahendra",
    specialty: "Fade Specialist",
    photoUrl: null,
    chairNumber: 2,
    rating: 4.8,
    schedule: [2, 3, 4, 5, 6, 0].map((day) => ({ day, start: "11:00", end: "20:00" })),
    leaveStart: null,
    leaveEnd: null,
    isActive: true,
    createdAt: isoDaysAgo(165),
    updatedAt: isoDaysAgo(8),
    completedThisMonth: 36,
  },
  {
    id: "b0000000-0000-4000-8000-000000000003",
    name: "Bagas Saputra",
    specialty: "Beard & Classic",
    photoUrl: null,
    chairNumber: 3,
    rating: 4.9,
    schedule: [1, 2, 3, 4, 5, 6].map((day) => ({ day, start: "12:00", end: "21:00" })),
    leaveStart: null,
    leaveEnd: null,
    isActive: true,
    createdAt: isoDaysAgo(150),
    updatedAt: isoDaysAgo(3),
    completedThisMonth: 31,
  },
  {
    id: "b0000000-0000-4000-8000-000000000004",
    name: "Ilham Ramadhan",
    specialty: "Junior Barber",
    photoUrl: null,
    chairNumber: null,
    rating: 4.7,
    schedule: [1, 2, 3, 4, 5].map((day) => ({ day, start: "12:00", end: "20:00" })),
    leaveStart: todayJakarta(),
    leaveEnd: todayJakarta(),
    isActive: false,
    createdAt: isoDaysAgo(90),
    updatedAt: isoDaysAgo(2),
    completedThisMonth: 12,
  },
];

export function createMockBarber(input: BarberInput): AdminBarber {
  const now = new Date().toISOString();
  const created: AdminBarber = {
    id: crypto.randomUUID(),
    name: input.name,
    specialty: input.specialty ?? null,
    photoUrl: input.photoUrl ?? null,
    chairNumber: input.chairNumber ?? null,
    rating: input.rating ?? 0,
    schedule: input.schedule ?? [],
    leaveStart: input.leaveStart ?? null,
    leaveEnd: input.leaveEnd ?? null,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
    completedThisMonth: 0,
  };

  mockBarbers.push(created);
  return created;
}

export function updateMockBarber(
  id: string,
  input: Partial<BarberInput>,
): AdminBarber | null {
  const index = mockBarbers.findIndex((barber) => barber.id === id);
  if (index === -1) return null;

  const current = mockBarbers[index];
  const updated: AdminBarber = {
    ...current,
    name: input.name ?? current.name,
    specialty: input.specialty === undefined ? current.specialty : input.specialty,
    photoUrl: input.photoUrl === undefined ? current.photoUrl : input.photoUrl,
    chairNumber: input.chairNumber === undefined ? current.chairNumber : input.chairNumber,
    rating: input.rating ?? current.rating,
    schedule: input.schedule ?? current.schedule,
    leaveStart: input.leaveStart === undefined ? current.leaveStart : input.leaveStart,
    leaveEnd: input.leaveEnd === undefined ? current.leaveEnd : input.leaveEnd,
    isActive: input.isActive ?? current.isActive,
    updatedAt: new Date().toISOString(),
  };

  mockBarbers[index] = updated;
  return updated;
}

// ---------------------------------------------------------------------------
// Staff & admin accounts
// ---------------------------------------------------------------------------

function toStaffMember(record: MockProfileRecord): StaffMember {
  return withoutPassword(record);
}

export function listMockStaff(): StaffMember[] {
  return mockProfiles
    .filter((profile) => profile.role === "ADMIN" || profile.role === "STAFF")
    .sort((left, right) => left.fullName.localeCompare(right.fullName))
    .map(toStaffMember);
}

export function createMockStaff(
  input: StaffInput,
  actorName: string,
): StaffMember | { error: "EMAIL_USED" } {
  const email = input.email.trim().toLowerCase();

  if (mockProfiles.some((profile) => profile.email.toLowerCase() === email)) {
    return { error: "EMAIL_USED" };
  }

  const actor = mockProfiles.find((profile) => profile.fullName === actorName);
  const now = new Date().toISOString();
  const created: MockProfileRecord = {
    id: crypto.randomUUID(),
    fullName: input.fullName,
    email,
    role: "STAFF",
    shift: input.shift ?? null,
    isActive: input.isActive ?? true,
    lastLoginAt: null,
    leaveStart: null,
    leaveEnd: null,
    createdBy: actor?.id ?? null,
    createdAt: now,
    updatedAt: now,
    password: null,
  };

  mockProfiles.push(created);
  return toStaffMember(created);
}

export function updateMockStaff(
  id: string,
  input: Partial<StaffInput>,
): StaffMember | { error: "NOT_FOUND" | "EMAIL_USED" } {
  const record = mockProfiles.find(
    (profile) => profile.id === id && profile.role === "STAFF",
  );
  if (!record) return { error: "NOT_FOUND" };

  if (
    input.email &&
    mockProfiles.some(
      (profile) =>
        profile.id !== id &&
        profile.email.toLowerCase() === input.email?.trim().toLowerCase(),
    )
  ) {
    return { error: "EMAIL_USED" };
  }

  record.fullName = input.fullName ?? record.fullName;
  record.email = input.email?.trim().toLowerCase() ?? record.email;
  record.shift = input.shift === undefined ? record.shift : input.shift;
  record.isActive = input.isActive ?? record.isActive;
  record.password = input.password ? input.password : record.password;
  record.updatedAt = new Date().toISOString();

  return toStaffMember(record);
}

export function listMockAdmins(): SuperAdminRow[] {
  return mockProfiles
    .filter((profile) => profile.role === "ADMIN")
    .sort((left, right) => left.fullName.localeCompare(right.fullName))
    .map((record) => ({
      ...toStaffMember(record),
      actionsToday: record.id === ADMIN_ANDI_ID ? 14 : 8,
    }));
}

export function getMockAdminDetail(id: string): SuperAdminDetail | null {
  const record = mockProfiles.find(
    (profile) => profile.id === id && profile.role === "ADMIN",
  );
  if (!record) return null;

  const creator = record.createdBy ? profileById(record.createdBy) : null;

  return {
    ...toStaffMember(record),
    actionsToday: record.id === ADMIN_ANDI_ID ? 14 : 8,
    createdByName: creator?.fullName ?? null,
  };
}

export function createMockAdmin(
  input: AdminAccountInput,
  actorName: string,
): SuperAdminDetail | { error: "EMAIL_USED" } {
  const email = input.email.trim().toLowerCase();

  if (mockProfiles.some((profile) => profile.email.toLowerCase() === email)) {
    return { error: "EMAIL_USED" };
  }

  const actor = mockProfiles.find((profile) => profile.fullName === actorName);
  const now = new Date().toISOString();
  const created: MockProfileRecord = {
    id: crypto.randomUUID(),
    fullName: input.fullName,
    email,
    role: "ADMIN",
    shift: input.shift ?? null,
    isActive: true,
    lastLoginAt: null,
    leaveStart: null,
    leaveEnd: null,
    createdBy: actor?.id ?? null,
    createdAt: now,
    updatedAt: now,
    password: input.password ?? null,
  };

  mockProfiles.push(created);

  return {
    ...toStaffMember(created),
    actionsToday: 0,
    createdByName: actor?.fullName ?? null,
  };
}

export function updateMockAdmin(
  id: string,
  input: Partial<AdminAccountInput>,
): SuperAdminDetail | { error: "NOT_FOUND" | "EMAIL_USED" } {
  const record = mockProfiles.find(
    (profile) => profile.id === id && profile.role === "ADMIN",
  );
  if (!record) return { error: "NOT_FOUND" };

  if (
    input.email &&
    mockProfiles.some(
      (profile) =>
        profile.id !== id &&
        profile.email.toLowerCase() === input.email?.trim().toLowerCase(),
    )
  ) {
    return { error: "EMAIL_USED" };
  }

  record.fullName = input.fullName ?? record.fullName;
  record.email = input.email?.trim().toLowerCase() ?? record.email;
  record.shift = input.shift === undefined ? record.shift : input.shift;
  record.password = input.password ? input.password : record.password;
  record.updatedAt = new Date().toISOString();

  return getMockAdminDetail(id) as SuperAdminDetail;
}

export function setMockAdminStatus(
  id: string,
  isActive: boolean,
): SuperAdminDetail | null {
  const record = mockProfiles.find(
    (profile) => profile.id === id && profile.role === "ADMIN",
  );
  if (!record) return null;

  record.isActive = isActive;
  record.updatedAt = new Date().toISOString();

  return getMockAdminDetail(id);
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

export const mockSettings: SettingsMap = {
  barbershop: {
    name: "LineCut Barbershop - Kemang Raya",
    address: "Jl. Kemang Raya No. 48, Bangka, Jakarta Selatan 12730",
    phone: "(021) 719-4820",
    capacityChairs: 3,
  },
  operating_hours: {
    monFri: { open: "10:00", close: "21:00" },
    satSun: { open: "09:00", close: "22:00" },
  },
  queue_rules: {
    noShowGraceMinutes: 10,
    cancellationDeadlineMinutes: 120,
    slotGapMinutes: 10,
    maxActiveBookingPerPhone: 2,
    slotIntervalMinutes: 30,
  },
  notification_settings: {
    tenMinutes: true,
    called: true,
    bookingConfirmed: true,
    bookingReminderH2: true,
    channels: ["IN_APP", "WEB_PUSH", "WHATSAPP"],
  },
};

export function publicMockBarbershop(): BarbershopPublic {
  return {
    barbershop: mockSettings.barbershop,
    operatingHours: mockSettings.operating_hours,
    timezone: "Asia/Jakarta",
  };
}

export function updateMockSettings(patch: Partial<SettingsMap>): SettingsMap {
  if (patch.barbershop) {
    mockSettings.barbershop = { ...mockSettings.barbershop, ...patch.barbershop };
  }
  if (patch.operating_hours) {
    mockSettings.operating_hours = {
      ...mockSettings.operating_hours,
      ...patch.operating_hours,
    };
  }
  if (patch.queue_rules) {
    mockSettings.queue_rules = { ...mockSettings.queue_rules, ...patch.queue_rules };
  }
  if (patch.notification_settings) {
    mockSettings.notification_settings = {
      ...mockSettings.notification_settings,
      ...patch.notification_settings,
    };
  }

  return mockSettings;
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

const CUSTOMER_RAKA_ID = "c0000000-0000-4000-8000-000000000001";
const CUSTOMER_DIMAS_ID = "c0000000-0000-4000-8000-000000000002";
const CUSTOMER_BUDI_ID = "c0000000-0000-4000-8000-000000000003";
const CUSTOMER_YOGA_ID = "c0000000-0000-4000-8000-000000000004";

function notification(partial: {
  id: string;
  customerId: string;
  queueCode: string | null;
  type: AppNotification["type"];
  title: string;
  message: string;
  channel: AppNotification["channel"];
  status: NotificationStatus;
  scheduledAt?: string | null;
  sentAt?: string | null;
  readAt?: string | null;
  retryCount?: number;
  minutesAgo: number;
}): AppNotification {
  return {
    id: partial.id,
    customerId: partial.customerId,
    queueId: null,
    bookingId: null,
    type: partial.type,
    title: partial.title,
    message: partial.message,
    channel: partial.channel,
    status: partial.status,
    scheduledAt: partial.scheduledAt ?? null,
    sentAt: partial.sentAt ?? null,
    readAt: partial.readAt ?? null,
    retryCount: partial.retryCount ?? 0,
    createdAt: isoMinutesAgo(partial.minutesAgo),
  };
}

const notificationRows: Array<{ row: AdminNotificationRow; unread: boolean }> = [
  {
    row: {
      notification: {
        ...notification({
          id: "d0000000-0000-4000-8000-000000000001",
          customerId: CUSTOMER_DIMAS_ID,
          queueCode: "A-009",
          type: "CALLED",
          title: "Giliranmu dipanggil",
          message: "Nomor A-009, silakan menuju kursi barber Reza Mahendra.",
          channel: "WEB_PUSH",
          status: "TERKIRIM",
          sentAt: isoMinutesAgo(18),
          readAt: null,
          minutesAgo: 18,
        }),
        queueCode: "A-009",
      },
      customerName: "Dimas",
      queueCode: "A-009",
    },
    unread: true,
  },
  {
    row: {
      notification: {
        ...notification({
          id: "d0000000-0000-4000-8000-000000000002",
          customerId: CUSTOMER_RAKA_ID,
          queueCode: "A-008",
          type: "TEN_MINUTES",
          title: "10 menit lagi giliranmu",
          message: "Siapkan diri, antrean A-008 akan dipanggil sekitar 10 menit lagi.",
          channel: "WHATSAPP",
          status: "TERKIRIM",
          sentAt: isoMinutesAgo(42),
          readAt: isoMinutesAgo(40),
          minutesAgo: 42,
        }),
        queueCode: "A-008",
      },
      customerName: "Raka",
      queueCode: "A-008",
    },
    unread: false,
  },
  {
    row: {
      notification: {
        ...notification({
          id: "d0000000-0000-4000-8000-000000000003",
          customerId: CUSTOMER_BUDI_ID,
          queueCode: null,
          type: "BOOKING_REMINDER",
          title: "Pengingat booking besok",
          message: "Booking Signature Haircut + Wash kamu dijadwalkan besok pukul 14:00.",
          channel: "WHATSAPP",
          status: "TERJADWAL",
          scheduledAt: new Date(NOW + 18 * 3_600_000).toISOString(),
          minutesAgo: 60,
        }),
        queueCode: null,
      },
      customerName: "Budi",
      queueCode: null,
    },
    unread: true,
  },
  {
    row: {
      notification: {
        ...notification({
          id: "d0000000-0000-4000-8000-000000000004",
          customerId: CUSTOMER_YOGA_ID,
          queueCode: "A-011",
          type: "CALLED",
          title: "Giliranmu dipanggil",
          message: "Nomor A-011, silakan menuju kursi barber Bagas Saputra.",
          channel: "WEB_PUSH",
          status: "GAGAL",
          retryCount: 2,
          minutesAgo: 90,
        }),
        queueCode: "A-011",
      },
      customerName: "Yoga",
      queueCode: "A-011",
    },
    unread: true,
  },
];

export function listMockAdminNotifications(input: {
  status?: string;
  search?: string;
}): AdminNotificationRow[] {
  const term = input.search?.trim().toLowerCase();

  return notificationRows
    .filter(({ row }) => !input.status || row.notification.status === input.status)
    .filter(
      ({ row }) =>
        !term ||
        row.customerName.toLowerCase().includes(term) ||
        (row.queueCode ?? "").toLowerCase().includes(term),
    )
    .map(({ row }) => row);
}

export function resendMockNotification(id: string): AppNotification | null {
  const entry = notificationRows.find(({ row }) => row.notification.id === id);
  if (!entry) return null;

  entry.row.notification.status = "TERKIRIM";
  entry.row.notification.sentAt = new Date().toISOString();
  entry.row.notification.retryCount += 1;

  return entry.row.notification;
}

export function listMockCustomerNotifications(input: {
  unreadOnly?: boolean;
}): AppNotification[] {
  return notificationRows
    .filter(({ unread }) => !input.unreadOnly || unread)
    .map(({ row }) => row.notification)
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
}

export function markMockCustomerNotificationRead(
  id: string,
): AppNotification | null {
  const entry = notificationRows.find(({ row }) => row.notification.id === id);
  if (!entry) return null;

  entry.row.notification.readAt = new Date().toISOString();
  entry.unread = false;

  return entry.row.notification;
}
