import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Role } from "@linecut/shared";
import { Spinner } from "@/components/ui/Spinner";
import { deniedPathForRole, useAuth } from "./auth-context";
import styles from "./RequireRole.module.css";

interface RequireRoleProps {
  roles: Role[];
  children?: ReactNode;
  loginPath?: string;
}

/**
 * Route guard. While the session query is pending we render a light loading
 * screen instead of redirecting, otherwise a hard refresh would bounce the
 * user to the login page.
 */
export function RequireRole({ roles, children, loginPath = "/admin/login" }: RequireRoleProps) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <div className={styles.loading}>
        <Spinner size="lg" />
        <p>Memeriksa sesi…</p>
      </div>
    );
  }

  if (status === "anonymous" || !user) {
    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  if (!roles.includes(user.role)) {
    return <Navigate to={deniedPathForRole(user.role, location.pathname)} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}
