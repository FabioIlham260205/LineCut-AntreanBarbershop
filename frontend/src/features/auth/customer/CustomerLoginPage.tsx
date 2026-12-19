import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useBarbershop } from "@/hooks/useBarbershop";
import { getErrorMessage } from "@/lib/api/client";
import { homePathForRole, useAuth } from "@/lib/auth";
import styles from "@/features/auth/AuthPage.module.css";

const schema = z.object({
  identifier: z.string().trim().min(1, "Email atau nomor HP wajib diisi."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

type Values = z.infer<typeof schema>;

export default function CustomerLoginPage() {
  const { status, role, loginCustomer } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const barbershopQuery = useBarbershop();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { identifier: "", password: "" },
    mode: "onTouched",
  });

  if (status === "authenticated") {
    const from = (location.state as { from?: string } | null)?.from;
    const target = from && from.startsWith("/") ? from : homePathForRole(role);
    return <Navigate to={target} replace />;
  }

  const onSubmit = async (values: Values) => {
    setFormError(null);
    try {
      const result = await loginCustomer(values.identifier, values.password);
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
            <img src="/logo-mark.svg" alt="" aria-hidden="true" className={styles.mark} width={42} height={42} />
            <span><strong>LineCut</strong><small>Antrean Barbershop</small></span>
          </Link>
          <p className={styles.eyebrow}>Akun pelanggan</p>
          <h1 className={styles.title}>Masuk untuk lihat booking dan riwayatmu.</h1>
          <p className={styles.lead}>Gunakan email atau nomor HP yang terdaftar. Belum punya akun? Daftar sebentar saja.</p>
        </div>
        <div className={styles.branchCard}>
          <strong>{branch?.name ?? "Imam Babershop - Probolinggo"}</strong>
          <p>{branch?.address ?? "Jl.A.A Maramis No 72"}</p>
          <p>{branch?.phone ?? "089666831352"}</p>
        </div>
      </header>

      <div className={styles.rightColumn}>
        <main className={styles.formArea}>
          <div className={styles.card}>
            <p className={styles.eyebrow}>Masuk</p>
            <h2 className={styles.cardTitle}>Masuk ke akun pelanggan</h2>
            <p className={styles.cardLead}>Masukkan email/nomor HP dan kata sandi.</p>

            <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input label="Email atau nomor HP" type="text" autoComplete="username" placeholder="nama@email.com atau 08..." required error={errors.identifier?.message} {...register("identifier")} />
              <div className={styles.passwordField}>
                <Input label="Kata sandi" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Masukkan kata sandi" required error={errors.password?.message} {...register("password")} />
                <button type="button" className={styles.showButton} onClick={() => setShowPassword((c) => !c)} aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}>
                  {showPassword ? "Sembunyikan" : "Tampilkan"}
                </button>
              </div>

              {formError ? <Alert tone="error" title="Gagal masuk">{formError}</Alert> : null}

              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>Masuk</Button>
            </form>

            <div className={styles.footer}>
              <Link to="/register" className={styles.backLink}>Buat akun baru</Link>
              <Link to="/forgot-password" className={styles.backLink}>Lupa kata sandi?</Link>
            </div>
          </div>
        </main>
        <footer className={styles.pageFooter}>
          LineCut Antrean Barbershop
        </footer>
      </div>
    </div>
  );
}
