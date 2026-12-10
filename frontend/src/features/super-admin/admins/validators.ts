import { z } from "zod";

export const adminAccountBase = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Nama minimal 2 karakter.")
    .max(100, "Nama maksimal 100 karakter."),
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email belum benar."),
  shift: z.string().trim().max(50, "Shift maksimal 50 karakter.").optional(),
  password: z.string().optional(),
});

export const createAdminFormSchema = adminAccountBase.refine(
  (values) => (values.password?.length ?? 0) >= 8,
  {
    path: ["password"],
    message: "Kata sandi minimal 8 karakter.",
  },
);

export const editAdminFormSchema = adminAccountBase.refine(
  (values) => !values.password || values.password.length >= 8,
  {
    path: ["password"],
    message: "Kata sandi minimal 8 karakter.",
  },
);

export type AdminFormValues = z.infer<typeof adminAccountBase>;
