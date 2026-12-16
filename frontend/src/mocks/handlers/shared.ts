import { HttpResponse } from "msw";
import type { PaginationMeta } from "@/types/pagination";

export const MOCK_DELAY = 250;

export function ok(data: unknown, status = 200) {
  return HttpResponse.json({ data }, { status });
}

export function created(data: unknown) {
  return ok(data, 201);
}

export function okPage<T>(data: T[], meta: PaginationMeta) {
  return HttpResponse.json({ data, meta });
}

export function fail(status: number, code: string, message: string) {
  return HttpResponse.json(
    { error: { code, message, details: null } },
    { status },
  );
}

export function pageMeta(page: number, pageSize: number, total: number): PaginationMeta {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}

export function paginate<T>(rows: T[], page: number, pageSize: number): T[] {
  const start = (page - 1) * pageSize;
  return rows.slice(start, start + pageSize);
}

export function readPageParams(url: URL): { page: number; pageSize: number } {
  const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
  const pageSize = Math.min(
    100,
    Math.max(1, Number(url.searchParams.get("pageSize") ?? 20) || 20),
  );

  return { page, pageSize };
}
