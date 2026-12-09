import { NavLink } from "react-router-dom";
import { cn } from "@/lib/cn";
import styles from "./Header.module.css";

const NAV_ITEMS = [
  { to: "/", label: "Beranda", end: true },
  { to: "/booking", label: "Booking" },
  { to: "/queue", label: "Cek Antrean" },
  { to: "/my", label: "Antrean Saya" },
  { to: "/my/notifications", label: "Notifikasi" },
];

export function Header() {
  return (
    <header className={styles.header}>
      <div className={cn("container", styles.inner)}>
        <NavLink to="/" className={styles.brand} aria-label="LineCut, kembali ke beranda">
          <span className={styles.mark} aria-hidden="true">
            LC
          </span>
          <span className={styles.brandText}>
            <strong>LineCut</strong>
            <small>Antrean Barbershop</small>
          </span>
        </NavLink>

        <nav className={styles.nav} aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn(styles.link, isActive && styles.active)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
