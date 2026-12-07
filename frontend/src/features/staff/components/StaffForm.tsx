import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import type { StaffInput, StaffMember } from "@/types/admin";
import { staffFormSchema } from "../validators";
import type { StaffFormValues } from "../validators";
import styles from "./StaffForm.module.css";

interface StaffFormProps {
  member?: StaffMember;
  onSubmit: (values: StaffInput) => void;
  onCancel: () => void;
  isSubmitting: boolean;
  formError?: string | null;
}

function toDefaults(member?: StaffMember): StaffFormValues {
  return {
    fullName: member?.fullName ?? "",
    email: member?.email ?? "",
    shift: member?.shift ?? "",
    password: "",
    isActive: member?.isActive ?? true,
  };
}

export function StaffForm({
  member,
  onSubmit,
  onCancel,
  isSubmitting,
  formError,
}: StaffFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StaffFormValues>({
    resolver: zodResolver(staffFormSchema),
    defaultValues: toDefaults(member),
    mode: "onTouched",
  });

  const submit = (values: StaffFormValues) => {
    onSubmit({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      shift: values.shift?.trim() || null,
      isActive: values.isActive,
      ...(values.password ? { password: values.password } : {}),
    });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit(submit)} noValidate>
      <div className={styles.grid}>
        <Input
          label="Nama lengkap"
          placeholder="Contoh: Rina Marlina"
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
          placeholder="Contoh: Front Desk"
          hint="Opsional."
          error={errors.shift?.message}
          {...register("shift")}
        />
        {member ? (
          <Input
            label="Kata sandi baru"
            type="password"
            autoComplete="new-password"
            placeholder="Kosongkan jika tidak diubah"
            hint="Minimal 8 karakter. Diperlukan agar staff bisa masuk konsol."
            error={errors.password?.message}
            {...register("password")}
          />
        ) : null}
      </div>

      {!member ? (
        <Alert tone="info" title="Akun staff dibuat tanpa kata sandi">
          Staff bisa diberikan kata sandi setelah akun tersimpan melalui tombol Ubah. Akun Admin
          dibuat lewat Manajemen Admin oleh Super Admin.
        </Alert>
      ) : null}

      <label className={styles.checkboxRow}>
        <input type="checkbox" {...register("isActive")} />
        <span>Akun aktif</span>
      </label>

      {formError ? <Alert tone="error" title="Gagal menyimpan">{formError}</Alert> : null}

      <div className={styles.actions}>
        <Button variant="ghost" onClick={onCancel} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          {member ? "Simpan perubahan" : "Tambah staff"}
        </Button>
      </div>
    </form>
  );
}
