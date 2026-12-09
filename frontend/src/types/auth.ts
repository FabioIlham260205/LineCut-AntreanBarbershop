import type { Role, SessionKind } from "@linecut/shared";

export interface SessionUser {
  sub: string;
  kind: SessionKind;
  role: Role;
  name: string;
  email: string;
}

export interface AdminProfile {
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

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  isRegistered: boolean;
  hairNotes: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type MeResponse =
  | { kind: "PROFILE"; profile: AdminProfile }
  | { kind: "CUSTOMER"; customer: CustomerSummary };

export interface AdminLoginResult {
  profile: AdminProfile;
  user: SessionUser;
}

export interface CustomerLoginResult {
  customer: CustomerSummary;
  user: SessionUser;
}

export interface CustomerRegisterInput {
  name: string;
  phone: string;
  email: string;
  password: string;
}

/** Roles that may enter the admin console. */
export const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "ADMIN", "STAFF"];

export function canEnterAdminConsole(role: Role | undefined): boolean {
  return role !== undefined && ADMIN_ROLES.includes(role);
}

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  ADMIN: "Admin",
  STAFF: "Staff",
  CUSTOMER: "Pelanggan",
};
