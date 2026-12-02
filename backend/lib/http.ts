import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { ApiError, isPostgresError } from "./errors";
import type { Paginated } from "./pagination";

export function json(body: unknown, status = 200): NextResponse {
  const response = NextResponse.json(body, { status });
  response.headers.set("x-request-id", crypto.randomUUID());
  return response;
}

export function ok(data: unknown, status = 200): NextResponse {
  return json({ data }, status);
}

export function created(data: unknown): NextResponse {
  return json({ data }, 201);
}

/**
 * Respons daftar berpaginasi: `{ data: [...], meta: {...} }`.
 *
 * Jangan dibungkus lagi dengan `ok()` supaya tidak menjadi
 * `{ data: { data: [...], meta: {...} } }`.
 */
export function okPage<T>(page: Paginated<T>, status = 200): NextResponse {
  return json({ data: page.data, meta: page.meta }, status);
}

export function fail(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return json(
      {
        error: {
          code: error.code,
          message: error.message,
          details: error.details ?? null,
        },
      },
      error.status,
    );
  }

  if (error instanceof ZodError) {
    return json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Input tidak valid.",
          details: error.flatten(),
        },
      },
      400,
    );
  }

  if (isPostgresError(error)) {
    if (error.code === "23P01") {
      return json(
        {
          error: {
            code: "SLOT_CONFLICT",
            message: "Jadwal tersebut baru saja terisi. Silakan pilih slot lain.",
            details: null,
          },
        },
        409,
      );
    }

    if (error.code === "23505") {
      return json(
        {
          error: {
            code: "DUPLICATE",
            message: "Data dengan nilai unik tersebut sudah ada.",
            details: null,
          },
        },
        409,
      );
    }
  }

  console.error("[api] unhandled error", error);
  return json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Terjadi kesalahan pada server.",
        details: null,
      },
    },
    500,
  );
}

export async function handle<T>(fn: () => Promise<T>): Promise<T | NextResponse> {
  try {
    return await fn();
  } catch (error) {
    return fail(error);
  }
}
