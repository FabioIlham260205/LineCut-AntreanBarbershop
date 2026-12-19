import { Button } from "@/components/ui/Button";
import { LinkButton } from "@/components/ui/LinkButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { env } from "@/config/env";
import { useServices } from "@/features/catalog/hooks";
import { useBarbershop } from "@/hooks/useBarbershop";
import { useQueueSummary } from "@/hooks/useQueueSummary";
import { formatClockId } from "@/lib/date";
import styles from "./LandingPage.module.css";

const STEPS = [
  {
    code: "01",
    title: "Pilih tanggal & jam",
    description: "Isi nama, nomor HP, lalu tentukan kapan kamu mau datang.",
  },
  {
    code: "02",
    title: "Dapat nomor antrean",
    description: "Kode booking dan nomor antrean langsung terbit setelah form dikirim.",
  },
  {
    code: "03",
    title: "Datang saat giliran",
    description: "Pantau posisi antrean dari HP, lalu datang saat nomor kamu dekat.",
  },
];

export default function LandingPage() {
  const summaryQuery = useQueueSummary();
  const barbershopQuery = useBarbershop();
  const servicesQuery = useServices();
  const pollSeconds = Math.round(env.queuePollInterval / 1000);

  const branch = barbershopQuery.data;
  const services = servicesQuery.data ?? [];
  const durations = services.map((service) => service.durationMinutes);
  const durationLabel =
    durations.length === 0
      ? "Sesuai layanan"
      : Math.min(...durations) === Math.max(...durations)
        ? `${durations[0]} menit`
        : `${Math.min(...durations)} - ${Math.max(...durations)} menit`;
  const serviceLabel =
    services.length === 0
      ? "Potong rambut"
      : services.length === 1
        ? services[0].name
        : `${services.length} pilihan layanan`;
  const hoursLabel = branch
    ? `${branch.operatingHours.monFri.open} - ${branch.operatingHours.monFri.close} WIB`
    : "09.00 - 20.00 WIB";
  const shopName = branch?.barbershop.name ?? "Imam Babershop - Probolinggo";
  const [shopTitle, shopCity] = shopName.split(/\s*[-–—]\s*/, 2);

  return (
    <div className={styles.page}>
      <section className={`container ${styles.hero}`}>
        <div className={styles.copy}>
          <h1 className={styles.title}>
            Potong rapi, <em>tanpa nunggu lama.</em>
          </h1>
          <p className={styles.lead}>
            Ambil nomor antrean dari HP, pantau posisi secara langsung, dan datang tepat saat
            giliranmu. Tidak perlu berdiri menunggu di depan kursi.
          </p>
          <div className={styles.cta}>
            <LinkButton to="/booking" size="lg">
              Ambil antrean
            </LinkButton>
            <LinkButton to="/queue" variant="secondary" size="lg">
              Cek antrean
            </LinkButton>
          </div>
          <ul className={styles.points}>
            <li>Konfirmasi instan</li>
            <li>Estimasi waktu tunggu</li>
            <li>Bisa dibatalkan selama menunggu</li>
          </ul>
        </div>

        <div className={styles.visual}>
          <div className={styles.ticket}>
            <div className={styles.ticketTop}>
              <span>Antrean hari ini</span>
              <span className={styles.liveTag}>
                <span className={styles.liveDot} aria-hidden="true" />
                Live
              </span>
            </div>

            {summaryQuery.isLoading ? (
              <div className={styles.ticketLoading} aria-label="Memuat ringkasan antrean">
                <Skeleton width="7rem" height="0.8rem" />
                <Skeleton width="6rem" height="4.2rem" />
                <Skeleton width="100%" height="1rem" />
                <Skeleton width="80%" height="1rem" />
              </div>
            ) : summaryQuery.isError || !summaryQuery.data ? (
              <div className={styles.ticketError}>
                <p className={styles.ticketErrorTitle}>Ringkasan belum tersedia</p>
                <p className={styles.ticketMeta}>Data antrean gagal dimuat.</p>
                <Button
                  variant="secondary"
                  onClick={() => void summaryQuery.refetch()}
                  isLoading={summaryQuery.isFetching}
                >
                  Coba lagi
                </Button>
              </div>
            ) : (
              <>
                <p className={styles.ticketLabel}>Sedang dilayani</p>
                <p className={styles.ticketNumber}>
                  {summaryQuery.data.nowServing ?? "-"}
                </p>
                {summaryQuery.data.nowServing === null ? (
                  <p className={styles.ticketMeta}>Belum ada nomor dipanggil.</p>
                ) : null}
                <div className={styles.ticketDivider} />
                <dl className={styles.ticketDetails}>
                  <div>
                    <dt>Menunggu</dt>
                    <dd>{summaryQuery.data.waitingCount} orang</dd>
                  </div>
                  <div>
                    <dt>Diperbarui</dt>
                    <dd>{formatClockId(summaryQuery.data.updatedAt)}</dd>
                  </div>
                </dl>
                <p className={styles.ticketRefresh}>
                  Diperbarui otomatis setiap {pollSeconds} detik.
                </p>
              </>
            )}
          </div>
          <div className={styles.stamp}>
            {shopTitle}
            {shopCity ? (
              <>
                <br />
                {shopCity}
              </>
            ) : null}
          </div>
        </div>
      </section>

      <section className={`container ${styles.infoStrip}`} aria-label="Informasi singkat">
        <div>
          <p className={styles.infoLabel}>Layanan</p>
          <p className={styles.infoValue}>{serviceLabel}</p>
        </div>
        <div>
          <p className={styles.infoLabel}>Jam buka (Sen-Jum)</p>
          <p className={styles.infoValue}>{hoursLabel}</p>
        </div>
        <div>
          <p className={styles.infoLabel}>Durasi layanan</p>
          <p className={styles.infoValue}>{durationLabel}</p>
        </div>
        <div>
          <p className={styles.infoLabel}>Pembayaran</p>
          <p className={styles.infoValue}>Di tempat</p>
        </div>
      </section>

      <section className={`container ${styles.section}`}>
        <div className={styles.flowLayout}>
          <div className={styles.flowIntro}>
            <p className={styles.eyebrow}>Alur singkat</p>
            <h2 className={styles.sectionTitle}>Tiga langkah, langsung antre.</h2>
            <p className={styles.flowLead}>
              Dari daftar hingga dipanggil barber, semua status tercatat dalam satu kode booking.
            </p>
          </div>
          <ol className={styles.steps}>
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className={index === 0 ? `${styles.step} ${styles.stepLead}` : styles.step}
              >
                <span className={styles.stepNumber}>{step.code}</span>
                <div className={styles.stepBody}>
                  <h3 className={styles.stepTitle}>{step.title}</h3>
                  <p className={styles.stepDescription}>{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className={`container ${styles.ctaPanel}`}>
        <div>
          <p className={styles.eyebrow}>Siap potong?</p>
          <h2 className={styles.ctaTitle}>Ambil nomor antreanmu sekarang.</h2>
          <p className={styles.ctaDescription}>
            Gratis, tanpa perlu membuat akun. Simpan kode booking untuk mengecek atau membatalkan
            antrean.
          </p>
        </div>
        <LinkButton to="/booking" size="lg">
          Booking sekarang
        </LinkButton>
      </section>
    </div>
  );
}
