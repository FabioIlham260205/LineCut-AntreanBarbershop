import nodemailer from "nodemailer";

import { ApiError } from "./errors";

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
};

function readSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const from = process.env.MAIL_FROM?.trim() || process.env.SMTP_FROM?.trim();
  if (!host || !from) return null;

  const rawPort = Number(process.env.SMTP_PORT ?? "587");
  const port = Number.isInteger(rawPort) && rawPort > 0 ? rawPort : 587;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();

  return {
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    user,
    pass,
    from,
  };
}

function readFrontendOrigin(): string | null {
  const origin = process.env.FRONTEND_ORIGIN?.split(",")[0]?.trim();
  return origin ? origin.replace(/\/+$/, "") : null;
}

export function assertMailConfigured(): void {
  if (!readSmtpConfig() || !readFrontendOrigin()) {
    throw new ApiError(
      500,
      "CONFIG_ERROR",
      "Email reset password belum dikonfigurasi (SMTP_HOST, SMTP_PORT, MAIL_FROM, FRONTEND_ORIGIN).",
    );
  }
}

export function buildPasswordResetUrl(token: string): string {
  const origin = readFrontendOrigin();
  if (!origin) {
    throw new ApiError(
      500,
      "CONFIG_ERROR",
      "FRONTEND_ORIGIN belum dikonfigurasi untuk tautan reset password.",
    );
  }
  return `${origin}/reset-password?token=${encodeURIComponent(token)}`;
}

export async function sendPasswordResetEmail(input: {
  to: string;
  name: string;
  token: string;
}): Promise<void> {
  const config = readSmtpConfig();
  if (!config) {
    assertMailConfigured();
    return;
  }

  const url = buildPasswordResetUrl(input.token);
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth:
      config.user && config.pass
        ? { user: config.user, pass: config.pass }
        : undefined,
  });

  try {
    await transporter.sendMail({
      from: config.from,
      to: input.to,
      subject: "Reset kata sandi akun LineCut",
      text: [
        `Halo ${input.name},`,
        "",
        "Kami menerima permintaan untuk mengatur ulang kata sandi akunmu.",
        `Buka tautan berikut (berlaku 15 menit): ${url}`,
        "",
        "Abaikan email ini jika kamu tidak memintanya.",
      ].join("\n"),
      html: [
        `<p>Halo ${escapeHtml(input.name)},</p>`,
        "<p>Kami menerima permintaan untuk mengatur ulang kata sandi akunmu.</p>",
        `<p>Buka tautan berikut (berlaku 15 menit): <a href="${escapeHtml(url)}">${escapeHtml(url)}</a></p>`,
        "<p>Abaikan email ini jika kamu tidak memintanya.</p>",
      ].join(""),
    });
  } catch (error) {
    console.error("[mail] gagal mengirim email reset password", error);
    throw new ApiError(
      502,
      "MAIL_FAILED",
      "Gagal mengirim email reset password. Coba lagi nanti.",
    );
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
