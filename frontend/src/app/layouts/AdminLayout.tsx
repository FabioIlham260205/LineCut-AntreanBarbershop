import { Suspense, useState } from "react";
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Spinner } from "@/components/ui/Spinner";
import { useBarbershop } from "@/hooks/useBarbershop";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/types/auth";
import styles from "./AdminLayout.module.css";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const ADMIN_NAV: NavItem[] = [
  { to: "/admin", label: "Dashboard", end: true },
  { to: "/admin/queues", label: "Manajemen Antrean" },
  { to: "/admin/bookings", label: "Manajemen Booking" },
  { to: "/admin/customers", label: "Manajemen Customer" },
  { to: "/admin/barbers", label: "Barber & Staff" },
  { to: "/admin/notifications", label: "Notifikasi" },
  { to: "/admin/reports", label: "Laporan" },
];

const SUPER_ADMIN_NAV: NavItem[] = [
  { to: "/super-admin", label: "Dashboard", end: true },
  { to: "/super-admin/admins", label: "Manajemen Admin" },
  { to: "/super-admin/monitoring", label: "Monitoring Sistem" },
  { to: "/super-admin/settings", label: "Pengaturan" },
];

export function AdminLayout() {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const barbershopQuery = useBarbershop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isSuperArea = location.pathname.startsWith("/super-admin");
  const navItems = isSuperArea ? SUPER_ADMIN_NAV : ADMIN_NAV;
  const areaLabel = isSuperArea ? "Konsol Super Admin" : "Konsol Admin";
  const branchName =
    barbershopQuery.data?.barbershop.name.replace(/^LineCut Barbershop\s*[-–—]\s*/i, "") ??
    "Kemang Raya";

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/admin/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href="#main-content">
        Lompat ke konten utama
      </a>

      {menuOpen ? (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Tutup menu navigasi"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside className={styles.sidebar} data-open={menuOpen ? "true" : "false"}>
        <div className={styles.brand}>
          <span className={styles.mark} aria-hidden="true">
            LC
          </span>
          <span className={styles.brandCopy}>
            <strong>LineCut</strong>
            <small>{areaLabel}</small>
          </span>
        </div>

        <p className={styles.branch}>{branchName}</p>

        <nav className={styles.nav} aria-label="Navigasi konsol">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                isActive ? `${styles.navLink} ${styles.navLinkActive}` : styles.navLink
              }
            >
              <span className={styles.navDot} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        {role === "SUPER_ADMIN" ? (
          <NavLink
            to={isSuperArea ? "/admin" : "/super-admin"}
            className={styles.consoleSwitch}
            onClick={() => setMenuOpen(false)}
          >
            {isSuperArea ? "Buka konsol admin" : "Buka konsol super admin"}
          </NavLink>
        ) : null}

        <div className={styles.sidebarFooter}>
          {user ? (
            <div className={styles.user}>
              <Avatar name={user.name} size="sm" />
              <div className={styles.userCopy}>
                <strong>{user.name}</strong>
                <span>{role ? ROLE_LABELS[role] : "Staf"}</span>
              </div>
            </div>
          ) : null}
          <button
            type="button"
            className={styles.logout}
            onClick={() => void handleLogout()}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      <div className={styles.body}>
        <header className={styles.topbar}>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={menuOpen}
            aria-label="Buka menu navigasi"
            onClick={() => setMenuOpen((current) => !current)}
          >
            <span aria-hidden="true">☰</span>
          </button>
          <p className={styles.topbarTitle}>{areaLabel}</p>
          <div className={styles.topbarUser}>
            {role ? <Badge tone={role === "SUPER_ADMIN" ? "gold" : "neutral"}>{ROLE_LABELS[role]}</Badge> : null}
            <span>{user?.name}</span>
          </div>
        </header>

        <main className={styles.main} id="main-content">
          <Suspense
            fallback={
              <div className={styles.loading}>
                <Spinner size="lg" />
                <p>Memuat halaman…</p>
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
      </div>

      <ScrollRestoration />
    </div>
  );
}
