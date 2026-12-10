import { LinkButton } from "@/components/ui/LinkButton";
import styles from "./NotFoundPage.module.css";

export function NotFoundPage() {
  return (
    <section className={`container ${styles.wrap}`}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Kursi ini tidak ada</h1>
      <p className={styles.description}>
        Halaman yang kamu cari sudah pindah atau belum pernah tersedia. Yuk kembali ke beranda
        atau langsung ambil antrean.
      </p>
      <div className={styles.actions}>
        <LinkButton to="/">Ke beranda</LinkButton>
        <LinkButton to="/booking" variant="secondary">
          Booking sekarang
        </LinkButton>
      </div>
    </section>
  );
}
