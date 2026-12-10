import type { Role } from "@linecut/shared";

export interface BarberScheduleEntry {
  /** 0 = Sunday, 6 = Saturday (Asia/Jakarta). */
  day: number;
  start: string;
  end: string;
}

export interface AdminBarber {
  id: string;
  name: string;
  specialty: string | null;
  photoUrl: string | null;
  chairNumber: number | null;
  rating: number;
  schedule: BarberScheduleEntry[];
  leaveStart: string | null;
  leaveEnd: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  completedThisMonth: number;
}

export interface StaffMember {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  shift: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  leaveStart: string | null;
  leaveEnd: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BarberInput {
  name: string;
  specialty?: string | null;
  photoUrl?: string | null;
  chairNumber?: number | null;
  rating?: number;
  schedule?: BarberScheduleEntry[];
  leaveStart?: string | null;
  leaveEnd?: string | null;
  isActive?: boolean;
}

export interface StaffInput {
  fullName: string;
  email: string;
  shift?: string | null;
  role?: "STAFF";
  isActive?: boolean;
  password?: string;
}

export interface SuperAdminRow extends StaffMember {
  actionsToday: number;
}

export interface SuperAdminDetail extends SuperAdminRow {
  createdByName: string | null;
}

export interface AdminAccountInput {
  fullName: string;
  email: string;
  password?: string;
  shift?: string | null;
}

export const DAY_LABELS = [
  "Minggu",
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
] as const;

/** Monday-first ordering used by the schedule editor. */
export const SCHEDULE_DAYS = [1, 2, 3, 4, 5, 6, 0] as const;

export interface AdminCustomerRow {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  isRegistered: boolean;
  totalBookings: number;
  lastVisitAt: string | null;
  createdAt: string;
}

export interface AdminCustomerBooking {
  code: string;
  queueCode: string | null;
  status: string;
  bookingStatus: string;
  visitDate: string;
  timeSlot: string;
  serviceName: string;
  barberName: string | null;
  createdAt: string;
}

export interface AdminCustomerDetail extends AdminCustomerRow {
  hairNotes: string | null;
  recentBookings: AdminCustomerBooking[];
}
