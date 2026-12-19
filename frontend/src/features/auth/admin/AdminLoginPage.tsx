import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useBarbershop } from "@/hooks/useBarbershop";
import { getErrorMessage } from "@/lib/api/client";
import { homePathForRole, useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/types/auth";
import styles from "@/features/auth/AuthPage.module.css";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email belum benar."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function AdminLoginPage() {
  const { status, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const barbershopQuery = useBarbershop();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  if (status === "authenticated") {
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && from.startsWith("/") ? from : homePathForRole(role);
    return <Navigate to={target} replace />;
  }

  const onSubmit = async (values: LoginValues) => {
    setFormError(null);

    try {
      const result = await login(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      const target = from && from.startsWith("/") ? from : homePathForRole(result.user.role);
      navigate(target, { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, "Gagal masuk. Coba lagi."));
    }
  };

  const branch = barbershopQuery.data?.barbershop;

  return (
    <div className={styles.page}>
      <header className={styles.brandPanel}>
        <div>
          <Link to="/" className={styles.brand}>
            <span className={styles.mark} aria-hidden="true">
              LC
            </span>
            <span>
              <strong>LineCut</strong>
              <small>Konsol Barbershop</small>
            </span>
          </Link>

          <p className={styles.eyebrow}>Area staf</p>
          <h1 className={styles.title}>Kelola antrean dan operasional cabang dari satu tempat.</h1>
          <p className={styles.lead}>
            Masuk dengan akun staf yang diberikan admin. Setelah masuk, kamu diarahkan otomatis
            sesuai peran: Staff, Admin, atau Super Admin.
          </p>
        </div>

        <div className={styles.branchCard}>
          <p className={styles.branchLabel}>Cabang</p>
          <strong>{branch?.name ?? "LineCut Barbershop - Kemang Raya"}</strong>
          <p>{branch?.address ?? "Jl. Kemang Raya No. 48, Jakarta Selatan"}</p>
          <p>{branch?.phone ?? "(021) 719-4820"}</p>
        </div>
      </header>

      <div className={styles.rightColumn}>
        <main className={styles.formArea}>
          <div className={styles.card}>
            <p className={styles.eyebrow}>Masuk akun</p>
            <h2 className={styles.cardTitle}>Masuk ke Konsol Admin</h2>
            <p className={styles.cardLead}>
              Gunakan email dan kata sandi akun staf LineCut.
            </p>

            <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input
                label="Email"
                type="email"
                autoComplete="username"
                placeholder="nama@linecut.id"
                required
                error={errors.email?.message}
                {...register("email")}
              />

              <div className={styles.passwordField}>
                <Input
                  label="Kata sandi"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  required
                  error={errors.password?.message}
                  {...register("password")}
                />
                <button
                  type="button"
                  className={styles.showButton}
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>

              {formError ? (
                <Alert tone="error" title="Gagal masuk">
                  {formError}
                </Alert>
              ) : null}

              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>
                Masuk
              </Button>
            </form>

            {import.meta.env.VITE_USE_MOCK === "true" ? (
              <div className={styles.demo}>
                <p className={styles.demoTitle}>Akun demo (mock)</p>
                <p>
                  Super Admin: <code>owner@linecut.id</code> / <code>Owner123!</code>
                </p>
                <p>
                  Admin: <code>andi.admin@linecut.id</code> / <code>Admin123!</code>
                </p>
                <p>
                  Staff: <code>rina.staff@linecut.id</code> / <code>Admin123!</code>
                </p>
              </div>
            ) : null}

            <div className={styles.footer}>
              <Link to="/" className={styles.backLink}>
                Kembali ke halaman pelanggan
              </Link>
              <Badge tone="neutral">{ROLE_LABELS.ADMIN} · {ROLE_LABELS.STAFF} · {ROLE_LABELS.SUPER_ADMIN}</Badge>
            </div>
          </div>
        </main>
        <footer className={styles.pageFooter}>
          LineCut Konsol Operasional
        </footer>
      </div>
    </div>
  );
}
