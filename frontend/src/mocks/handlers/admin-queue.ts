import { delay, http } from "msw";
import { currentMockProfile } from "@/mocks/admin-data";
import {
  applyMockAdminQueueAction,
  getMockAdminQueueDetail,
  listMockAdminQueues,
} from "@/mocks/admin-queue-data";
import type { AdminProfile } from "@/types/auth";
import {
  fail,
  MOCK_DELAY,
  ok,
  okPage,
  pageMeta,
  paginate,
  readPageParams,
} from "./shared";

function canManage(profile: AdminProfile): boolean {
  return profile.role === "ADMIN" || profile.role === "SUPER_ADMIN";
}

function unauthorized() {
  return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
}

function forbidden() {
  return fail(403, "FORBIDDEN", "Kamu tidak punya akses ke halaman ini.");
}

const ACTION_ERRORS = {
  NOT_FOUND: { status: 404, code: "NOT_FOUND", message: "Antrean tidak ditemukan." },
  INVALID_TRANSITION: {
    status: 409,
    code: "INVALID_TRANSITION",
    message: "Status antrean tidak dapat diubah ke status tersebut.",
  },
  INVALID_STATUS: {
    status: 409,
    code: "INVALID_STATUS",
    message: "Notifikasi 10 menit hanya untuk antrean aktif.",
  },
  BARBER_REQUIRED: {
    status: 400,
    code: "VALIDATION_ERROR",
    message: "Pilih barber sebelum memanggil antrean.",
  },
  BARBER_NOT_FOUND: {
    status: 404,
    code: "NOT_FOUND",
    message: "Barber tidak ditemukan atau tidak aktif.",
  },
  BARBER_BUSY: {
    status: 409,
    code: "BARBER_BUSY",
    message: "Barber tersebut masih melayani antrean lain.",
  },
} as const;

export const adminQueueHandlers = [
  http.get("/api/admin/queues", async ({ request }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();

    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const rows = listMockAdminQueues({
      date: url.searchParams.get("date") ?? undefined,
      status: url.searchParams.get("status") ?? undefined,
      barberId: url.searchParams.get("barberId") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
    });

    return okPage(paginate(rows, page, pageSize), pageMeta(page, pageSize, rows.length));
  }),

  http.get("/api/admin/queues/:id", async ({ params }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();

    const detail = getMockAdminQueueDetail(String(params.id));
    if (!detail) return fail(404, "NOT_FOUND", "Antrean tidak ditemukan.");

    return ok(detail);
  }),

  http.post("/api/admin/queues/:id/:action", async ({ params, request }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const body = (await request.json().catch(() => ({}))) as {
      barberId?: string;
      reason?: string;
    };

    const result = applyMockAdminQueueAction(
      String(params.id),
      String(params.action) as Parameters<typeof applyMockAdminQueueAction>[1],
      body,
    );

    if ("error" in result) {
      const error = ACTION_ERRORS[result.error];
      return fail(error.status, error.code, error.message);
    }

    if (String(params.action) === "notify") {
      return ok({ sent: true });
    }

    return ok(result.entry.queue);
  }),
];
