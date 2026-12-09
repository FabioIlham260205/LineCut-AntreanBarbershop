import { Link } from "react-router-dom";
import styles from "./Footer.module.css";

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`container ${styles.grid}`}>
        <div>
          <p className={styles.brand}>LineCut</p>
          <p className={styles.tagline}>
            Antrean barbershop yang rapi, transparan, dan tanpa drama menunggu.
          </p>
        </div>

        <div>
          <p className={styles.heading}>Jam Buka</p>
          <p className={styles.line}>Senin – Sabtu · 09.00 – 20.00</p>
          <p className={styles.line}>Minggu · 10.00 – 18.00</p>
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
        <p>© {CURRENT_YEAR} LineCut Antrean Barbershop.</p>
        <p>Satu cabang, satu layanan: potong rambut.</p>
      </div>
    </footer>
  );
}
