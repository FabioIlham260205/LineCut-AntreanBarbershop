import axios from "axios";
import type { AxiosError } from "axios";
import { env } from "@/config/env";
import { ApiError } from "@/types/api";
import type { ApiErrorBody } from "@/types/api";

export const api = axios.create({
  baseURL: env.apiBaseUrl,
  withCredentials: true,
  timeout: 15_000,
  headers: {
    "Content-Type": "application/json",
  },
});

const FALLBACK_MESSAGES: Record<number, string> = {
  400: "Permintaan tidak valid. Periksa kembali data yang diisi.",
  401: "Sesi kamu sudah berakhir. Silakan masuk kembali.",
  403: "Kamu tidak punya akses ke halaman ini.",
  404: "Data yang dicari tidak ditemukan.",
  409: "Jadwal yang dipilih sudah penuh. Silakan pilih waktu lain.",
  422: "Data yang dikirim belum sesuai. Periksa kembali form kamu.",
  429: "Terlalu banyak percobaan. Coba lagi beberapa saat.",
  500: "Terjadi masalah di server. Coba lagi sebentar.",
};

function resolveMessage(status: number, body?: ApiErrorBody): string {
  const message = body?.error?.message?.trim();
  return message || FALLBACK_MESSAGES[status] || "Terjadi kesalahan. Coba lagi.";
}

/**
 * Every successful LineCut response is wrapped as `{ data }` or
 * `{ data, meta }`. Unwrap it centrally so feature APIs only deal with the
 * payload, while list endpoints can still read `response.meta`.
 */
api.interceptors.response.use(
  (response) => {
    const body = response.data as unknown;

    if (body !== null && typeof body === "object" && "data" in body) {
      const envelope = body as { data: unknown; meta?: unknown };
      (response as { data: unknown }).data = envelope.data;
      if (envelope.meta !== undefined) {
        (response as { meta?: unknown }).meta = envelope.meta;
      }
    }

    return response;
  },
  (error: AxiosError<ApiErrorBody>) => {
    if (error.response) {
      const { status, data } = error.response;
      const apiError = data?.error;

      if (status === 401) {
        // TODO(Tio/auth): arahkan staf ke halaman login sesuai role.
      }

      return Promise.reject(
        new ApiError(
          status,
          resolveMessage(status, data),
          apiError?.code,
          apiError?.details,
        ),
      );
    }

    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      return Promise.reject(
        new ApiError(0, "Server terlalu lama merespons. Periksa koneksi lalu coba lagi."),
      );
    }

    return Promise.reject(
      new ApiError(0, "Tidak dapat terhubung ke server. Periksa koneksi internet kamu."),
    );
  },
);

export function getErrorMessage(error: unknown, fallback = "Terjadi kesalahan. Coba lagi."): string {
  if (error instanceof ApiError) {
    return error.message;
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
