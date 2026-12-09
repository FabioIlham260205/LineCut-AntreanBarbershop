import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { AdminAccountInput, SuperAdminRow } from "@/types/admin";
import {
  createAdminFormSchema,
  editAdminFormSchema,
} from "../validators";
import type { AdminFormValues } from "../validators";
import styles from "./AdminForm.module.css";

interface AdminFormProps {
  admin?: SuperAdminRow;
  onSubmit: (values: AdminAccountInput) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  formError?: string | null;
}

function toDefaults(admin?: SuperAdminRow): AdminFormValues {
  return {
    fullName: admin?.fullName ?? "",
    email: admin?.email ?? "",
    shift: admin?.shift ?? "",
    password: "",
  };
}

export function AdminForm({
  admin,
  onSubmit,
  onCancel,
  isSubmitting,
  formError,
}: AdminFormProps) {
  const isEdit = Boolean(admin);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminFormValues>({
    resolver: zodResolver(
      isEdit ? editAdminFormSchema : createAdminFormSchema,
    ),
    defaultValues: toDefaults(admin),
    mode: "onTouched",
  });

  const submit = (values: AdminFormValues) => {
    onSubmit({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      shift: values.shift?.trim() || null,
      ...(values.password ? { password: values.password } : {}),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
      <div className={styles.grid}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Nadia Kusuma"
          required
          error={errors.fullName?.message}
          {...register("fullName")}
        />
        <Input
          label="Email"
          type="email"
          placeholder="nama@linecut.id"
          autoComplete="off"
          required
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Shift"
          placeholder="Contoh: Pagi (10:00-17:00)"
          hint="Opsional."
          error={errors.shift?.message}
          {...register("shift")}
        />
        <Input
          label={isEdit ? "Kata sandi baru" : "Kata sandi"}
          type="password"
          autoComplete="new-password"
          placeholder={isEdit ? "Kosongkan jika tidak diubah" : "Minimal 8 karakter"}
          hint={
            isEdit
              ? "Kosongkan jika tidak ingin mengganti kata sandi."
              : "Dipakai admin untuk masuk ke konsol admin."
          }
          required={!isEdit}
          error={errors.password?.message}
          {...register("password")}
        />
      </div>

      {formError ? (
        <Alert tone="error" title="Gagal menyimpan">
          <p>{formError}</p>
        </Alert>
      ) : null}

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {isEdit ? "Simpan perubahan" : "Tambah admin"}
        </Button>
      </div>
    </form>
  );
}
