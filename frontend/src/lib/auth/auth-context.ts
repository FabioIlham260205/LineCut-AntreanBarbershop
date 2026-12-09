import { createContext, useContext } from "react";
import type { Role } from "@linecut/shared";
import type {
  AdminLoginResult,
  AdminProfile,
  CustomerSummary,
  SessionUser,
} from "@/types/auth";

export type AuthStatus = "loading" | "authenticated" | "anonymous";

export interface AuthContextValue {
  status: AuthStatus;
  user: SessionUser | null;
  profile: AdminProfile | null;
  customer: CustomerSummary | null;
  role: Role | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AdminLoginResult>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth harus dipakai di dalam AuthProvider.");
  }

  return context;
}

export function homePathForRole(role: Role | null | undefined): string {
  switch (role) {
    case "SUPER_ADMIN":
      return "/super-admin/admins";
    case "ADMIN":
    case "STAFF":
      return "/admin";
    default:
      return "/";
  }
}
