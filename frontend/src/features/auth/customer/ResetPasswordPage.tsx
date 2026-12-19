import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useSearchParams } from "react-router-dom";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useBarbershop } from "@/hooks/useBarbershop";
import { getErrorMessage } from "@/lib/api/client";
import { resetPassword } from "@/lib/auth/auth-api";
import styles from "@/features/auth/AuthPage.module.css";

const schema = z.object({
  newPassword: z.string().min(6, "Kata sandi minimal 6 karakter."),
  confirmPassword: z.string().min(6, "Konfirmasi kata sandi minimal 6 karakter."),
}).refine((v) => v.newPassword === v.confirmPassword, {
  message: "Konfirmasi kata sandi tidak sama.",
  path: ["confirmPassword"],
});

type Values = z.infer<typeof schema>;

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const barbershopQuery = useBarbershop();
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { newPassword: "", confirmPassword: "" },
    mode: "onTouched",
  });

  const onSubmit = async (values: Values) => {
    setFormError(null);
    if (!token) {
      setFormError("Token reset tidak ditemukan. Gunakan tautan dari email.");
      return;
    }
    try {
      await resetPassword(token, values.newPassword);
      setDone(true);
    } catch (error) {
      setFormError(getErrorMessage(error, "Gagal mengatur ulang kata sandi."));
    }
  };

  const branch = barbershopQuery.data?.barbershop;

  return (
    <div className={styles.page}>
      <header className={styles.brandPanel}>
        <div>
          <Link to="/" className={styles.brand}><img src="/logo-mark.svg" alt="" aria-hidden="true" className={styles.mark} width={42} height={42} /><span><strong>LineCut</strong><small>Antrean Barbershop</small></span></Link>
          <p className={styles.eyebrow}>Akun pelanggan</p>
          <h1 className={styles.title}>Atur ulang kata sandi akunmu.</h1>
          <p className={styles.lead}>Masukkan kata sandi baru untuk akun pelangganmu.</p>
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
            <p className={styles.eyebrow}>Kata sandi baru</p>
            <h2 className={styles.cardTitle}>Reset kata sandi</h2>
            <p className={styles.cardLead}>Buat kata sandi baru untuk akunmu.</p>
            {done ? (
              <Alert tone="success" title="Kata sandi diperbarui">
                Kata sandi berhasil diubah. Silakan masuk dengan kata sandi baru.
              </Alert>
            ) : (
              <form className={styles.form} onSubmit={handleSubmit(onSubmit)} noValidate>
                {!token ? <Alert tone="warning" title="Token tidak ada">Buka halaman ini dari tautan reset di email.</Alert> : null}
                <Input label="Kata sandi baru" type="password" autoComplete="new-password" placeholder="Minimal 6 karakter" required error={errors.newPassword?.message} {...register("newPassword")} />
                <Input label="Konfirmasi kata sandi" type="password" autoComplete="new-password" placeholder="Ulangi kata sandi" required error={errors.confirmPassword?.message} {...register("confirmPassword")} />
                {formError ? <Alert tone="error" title="Gagal reset">{formError}</Alert> : null}
                <Button type="submit" size="lg" fullWidth isLoading={isSubmitting}>Simpan kata sandi baru</Button>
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
