import { z } from "zod";

/** Response envelope used by every LineCut API endpoint. */

export const apiErrorCodeValues = [
  "VALIDATION_ERROR",
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "INVALID_CREDENTIALS",
  "ACCOUNT_INACTIVE",
  "ACCOUNT_EXISTS",
  "EMAIL_USED",
  "SLOT_CONFLICT",
  "BOOKING_LIMIT",
  "CANCELLATION_DEADLINE",
  "INVALID_STATUS",
  "INVALID_TRANSITION",
  "ALREADY_CHECKED_IN",
  "CHECK_IN_DATE",
  "DUPLICATE",
  "ORIGIN_NOT_ALLOWED",
  "RATE_LIMITED",
  "DATABASE_UNAVAILABLE",
  "CONFIG_ERROR",
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof apiErrorCodeValues)[number] | (string & {});

export interface ApiErrorDetail {
  code: ApiErrorCode;
  message: string;
  details?: unknown;
}

export const apiErrorBodySchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.unknown().nullable().optional(),
  }),
});

export type ApiErrorBody = z.infer<typeof apiErrorBodySchema>;

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export const paginationMetaSchema = z.object({
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().positive(),
});

export interface ApiSuccess<T> {
  data: T;
}

export interface ApiPage<T> {
  data: T[];
  meta: PaginationMeta;
}

/** `{ data, meta }` — used by list endpoints. */
export const apiPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    meta: paginationMetaSchema,
  });

/** `{ data }` — used by single-object endpoints. */
export const apiSuccessSchema = <T extends z.ZodType>(data: T) =>
  z.object({ data });
