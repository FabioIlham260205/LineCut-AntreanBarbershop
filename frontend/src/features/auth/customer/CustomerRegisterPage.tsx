import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useBarbershop } from "@/hooks/useBarbershop";
import { getErrorMessage } from "@/lib/api/client";
import { homePathForRole, useAuth } from "@/lib/auth";
import styles from "@/features/auth/AuthPage.module.css";

const schema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter."),
  phone: z.string().trim().min(8, "Nomor HP tidak valid."),
  email: z.string().trim().email("Format email belum benar."),
  password: z.string().min(6, "Kata sandi minimal 6 karakter."),
});

type Values = z.infer<typeof schema>;

export default function CustomerRegisterPage() {
  const { status, role, registerCustomer } = useAuth();
  const navigate = useNavigate();
  const barbershopQuery = useBarbershop();
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", phone: "", email: "", password: "" },
    mode: "onTouched",
  });

  if (status === "authenticated") return <Navigate to={homePathForRole(role)} replace />;

  const onSubmit = async (values: Values) => {
    setFormError(null);
    try {
      const result = await registerCustomer(values);
      navigate(homePathForRole(result.user.role), { replace: true });
    } catch (error) {
      setFormError(getErrorMessage(error, "Gagal mendaftar. Coba lagi."));
    }
  };

  const branch = barbershopQuery.data?.barbershop;

  return (
    <div className={styles.page}>
      <header className={styles.brandPanel}>
        <div>
          <Link to="/" className={styles.brand}><img src="/logo-mark.svg" alt="" aria-hidden="true" className={styles.mark} width={42} height={42} /><span><strong>LineCut</strong><small>Antrean Barbershop</small></span></Link>
          <p className={styles.eyebrow}>Akun pelanggan</p>
          <h1 className={styles.title}>Buat akun untuk simpan riwayat bookingmu.</h1>
          <p className={styles.lead}>Daftar sekali, lalu pantau booking dan riwayat dengan mudah.</p>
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
            <p className={styles.eyebrow}>Daftar</p>
            <h2 className={styles.cardTitle}>Buat akun pelanggan</h2>
            <p className={styles.cardLead}>Isi data di bawah untuk membuat akun.</p>
            <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
              <Input label="Nama lengkap" placeholder="Nama kamu" required error={errors.name?.message} {...register("name")} />
              <Input label="Nomor HP" placeholder="08..." required error={errors.phone?.message} {...register("phone")} />
              <Input label="Email" type="email" autoComplete="email" placeholder="nama@email.com" required error={errors.email?.message} {...register("email")} />
              <Input label="Kata sandi" type="password" autoComplete="new-password" placeholder="Minimal 6 karakter" required error={errors.password?.message} {...register("password")} />
              {formError ? <Alert tone="error" title="Gagal mendaftar">{formError}</Alert> : null}
              <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>Daftar</Button>
            </form>
            <div className={styles.footer}>
              <Link to="/login" className={styles.backLink}>Sudah punya akun? Masuk</Link>
              <Link to="/" className={styles.backLink}>Kembali ke beranda</Link>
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
