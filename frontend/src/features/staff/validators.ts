import { z } from "zod";

const optionalNumber = (message: string, validate: (value: number) => boolean) =>
  z
    .string()
    .trim()
    .refine(
      (value) => value === "" || (/^\d+$/.test(value) && validate(Number(value))),
      message,
    );

export const barberFormSchema = z
  .object({
    name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100, "Nama maksimal 100 karakter."),
    specialty: z.string().trim().max(150, "Spesialisasi maksimal 150 karakter.").optional(),
    chairNumber: optionalNumber("Nomor kursi harus angka bulat positif.", (value) => value > 0),
    rating: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === "" || (!Number.isNaN(Number(value)) && Number(value) >= 0 && Number(value) <= 5),
        "Rating harus antara 0 dan 5.",
      ),
    photoUrl: z
      .string()
      .trim()
      .refine(
        (value) => value === "" || /^https?:\/\/.+/.test(value),
        "URL foto harus diawali http:// atau https://.",
      ),
    leaveStart: z.string().optional(),
    leaveEnd: z.string().optional(),
    isActive: z.boolean(),
  })
  .refine(
    (values) =>
      !values.leaveStart || !values.leaveEnd || values.leaveEnd >= values.leaveStart,
    {
      path: ["leaveEnd"],
      message: "Tanggal selesai tidak boleh sebelum tanggal mulai.",
    },
  );

export type BarberFormValues = z.infer<typeof barberFormSchema>;

export const staffFormSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Nama minimal 2 karakter.")
      .max(100, "Nama maksimal 100 karakter."),
    email: z.string().trim().min(1, "Email wajib diisi.").email("Format email belum benar."),
    shift: z.string().trim().max(50, "Shift maksimal 50 karakter.").optional(),
    password: z.string().optional(),
    isActive: z.boolean(),
  })
  .refine((values) => !values.password || values.password.length >= 8, {
    path: ["password"],
    message: "Kata sandi minimal 8 karakter.",
  });

export type StaffFormValues = z.infer<typeof staffFormSchema>;
