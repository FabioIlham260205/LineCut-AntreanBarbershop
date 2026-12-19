import { Link } from "react-router-dom";
import { useBarbershop } from "@/hooks/useBarbershop";
import styles from "./Footer.module.css";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { data } = useBarbershop();
  const monFri = data?.operatingHours.monFri;
  const satSun = data?.operatingHours.satSun;

  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>LineCut</p>
          <p className={styles.tagline}>
            Antrean barbershop yang rapi, transparan, dan bisa dipantau dari HP.
          </p>
        </div>

        <div>
          <p className={styles.heading}>Jam Buka</p>
          <p className={styles.line}>
            Senin - Jumat ·{" "}
            {monFri ? `${monFri.open} - ${monFri.close} WIB` : "09.00 - 20.00 WIB"}
          </p>
          <p className={styles.line}>
            Sabtu - Minggu ·{" "}
            {satSun ? `${satSun.open} - ${satSun.close} WIB` : "09.00 - 20.00 WIB"}
          </p>
        </div>

        <div>
          <p className={styles.heading}>Navigasi</p>
          <div className={styles.links}>
            <Link to="/booking">Booking</Link>
            <Link to="/queue">Cek antrean</Link>
            <Link to="/my">Antrean saya</Link>
          </div>
        </div>
      </div>

      <div className={`container ${styles.bottom}`}>
        <p>© {CURRENT_YEAR} {data?.barbershop.name ?? "Imam Babershop - Probolinggo"}.</p>
        <p>{data?.barbershop.address ?? "Jl.A.A Maramis No 72"} · {data?.barbershop.phone ?? "089666831352"}</p>
      </div>
    </footer>
  );
}
