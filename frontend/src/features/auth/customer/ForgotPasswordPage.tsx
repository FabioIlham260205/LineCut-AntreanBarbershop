import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useBarbershop } from "@/hooks/useBarbershop";
import { getErrorMessage } from "@/lib/api/client";
import { forgotPassword } from "@/lib/auth/auth-api";
import styles from "@/features/auth/AuthPage.module.css";

const schema = z.object({
  email: z.string().trim().email("Format email belum benar."),
});

type Values = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const barbershopQuery = useBarbershop();
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const onSubmit = async (values: Values) => {
    setFormError(null);
    try {
      await forgotPassword(values.email);
      setSent(true);
    } catch (error) {
      setFormError(getErrorMessage(error, "Gagal mengirim permintaan. Coba lagi."));
    }
  };

  const branch = barbershopQuery.data?.barbershop;

  return (
    <div className={styles.page}>
      <header className={styles.brandPanel}>
        <div>
          <Link to="/" className={styles.brand}><img src="/logo-mark.svg" alt="" aria-hidden="true" className={styles.mark} width={42} height={42} /><span><strong>LineCut</strong><small>Antrean Barbershop</small></span></Link>
          <p className={styles.eyebrow}>Akun pelanggan</p>
          <h1 className={styles.title}>Lupa kata sandi? Kami bantu reset.</h1>
          <p className={styles.lead}>Masukkan email terdaftar. Kami akan kirim tautan untuk mengatur ulang kata sandi.</p>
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
            <p className={styles.eyebrow}>Reset kata sandi</p>
            <h2 className={styles.cardTitle}>Lupa kata sandi</h2>
            <p className={styles.cardLead}>Masukkan email akunmu.</p>
            {sent ? (
              <Alert tone="success" title="Permintaan diterima">
                Jika email terdaftar, tautan reset kata sandi akan dikirim. Cek inbox kamu.
              </Alert>
            ) : (
              <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
                <Input label="Email" type="email" autoComplete="email" placeholder="nama@email.com" required error={errors.email?.message} {...register("email")} />
                {formError ? <Alert tone="error" title="Gagal mengirim">{formError}</Alert> : null}
                <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>Kirim tautan reset</Button>
              </form>
            )}
            <div className={styles.footer}>
              <Link to="/login" className={styles.backLink}>Kembali ke masuk</Link>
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
