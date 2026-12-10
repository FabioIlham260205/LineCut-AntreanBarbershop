import { delay, http } from "msw";
import {
  createMockBarber,
  createMockStaff,
  currentMockProfile,
  listMockAdminNotifications,
  listMockCustomerNotifications,
  listMockStaff,
  markMockCustomerNotificationRead,
  mockBarbers,
  resendMockNotification,
  updateMockBarber,
  updateMockStaff,
} from "@/mocks/admin-data";
import type { AdminProfile } from "@/types/auth";
import type { BarberInput, StaffInput } from "@/types/admin";
import {
  created,
  fail,
  MOCK_DELAY,
  ok,
  okPage,
  pageMeta,
  paginate,
  readPageParams,
} from "./shared";

import { mockAdminBookings, mockAdminCustomers, toCustomerRow } from "@/mocks/admin-booking-data";

function canManage(profile: AdminProfile): boolean {
  return profile.role === "ADMIN" || profile.role === "SUPER_ADMIN";
}

function unauthorized() {
  return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
}

function forbidden() {
  return fail(403, "FORBIDDEN", "Kamu tidak punya akses ke halaman ini.");
}

export const adminHandlers = [
  http.get("/api/admin/barbers", async () => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) return unauthorized();

    return ok(mockBarbers);
  }),

  http.post("/api/admin/barbers", async ({ request }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const body = (await request.json().catch(() => ({}))) as Partial<BarberInput>;

    if (typeof body.name !== "string" || body.name.trim().length < 2) {
      return fail(400, "VALIDATION_ERROR", "Nama barber minimal 2 karakter.");
    }

    return created(createMockBarber({ ...body, name: body.name.trim() } as BarberInput));
  }),

  http.patch("/api/admin/barbers/:id", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const body = (await request.json().catch(() => ({}))) as Partial<BarberInput>;
    const updated = updateMockBarber(String(params.id), body);

    if (!updated) return fail(404, "NOT_FOUND", "Barber tidak ditemukan.");

    return ok(updated);
  }),

  http.get("/api/admin/staff", async () => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) return unauthorized();

    return ok(listMockStaff());
  }),

  http.post("/api/admin/staff", async ({ request }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const body = (await request.json().catch(() => ({}))) as Partial<StaffInput>;

    if (
      typeof body.fullName !== "string" ||
      body.fullName.trim().length < 2 ||
      typeof body.email !== "string"
    ) {
      return fail(400, "VALIDATION_ERROR", "Nama dan email staff wajib diisi.");
    }

    if ((body as { role?: string }).role === "ADMIN") {
      return fail(400, "VALIDATION_ERROR", "Akun Admin dibuat melalui Manajemen Admin.");
    }

    const result = createMockStaff(
      {
        fullName: body.fullName.trim(),
        email: body.email.trim(),
        shift: body.shift ?? null,
        isActive: body.isActive ?? true,
      },
      profile.fullName,
    );

    if ("error" in result) {
      return fail(409, "EMAIL_USED", "Email sudah terdaftar.");
    }

    return created(result);
  }),

  http.patch("/api/admin/staff/:id", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const body = (await request.json().catch(() => ({}))) as Partial<StaffInput>;
    const result = updateMockStaff(String(params.id), body);

    if ("error" in result) {
      if (result.error === "EMAIL_USED") {
        return fail(409, "EMAIL_USED", "Email sudah terdaftar.");
      }
      return fail(404, "NOT_FOUND", "Staff tidak ditemukan.");
    }

    return ok(result);
  }),

  http.get("/api/admin/notifications", async ({ request }) => {
    await delay(MOCK_DELAY);

    if (!currentMockProfile()) return unauthorized();

    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const status = url.searchParams.get("status") ?? undefined;
    const search = url.searchParams.get("search") ?? undefined;
    const rows = listMockAdminNotifications({ status, search });

    return okPage(paginate(rows, page, pageSize), pageMeta(page, pageSize, rows.length));
  }),

  http.post("/api/admin/notifications/:id/resend", async ({ params }) => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();

    const updated = resendMockNotification(String(params.id));
    if (!updated) return fail(404, "NOT_FOUND", "Notifikasi tidak ditemukan.");

    return ok(updated);
  }),

  http.get("/api/notifications", async ({ request }) => {
    await delay(MOCK_DELAY);

    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const unreadOnly = url.searchParams.get("unread") === "true";
    const rows = listMockCustomerNotifications({ unreadOnly });

    return okPage(paginate(rows, page, pageSize), pageMeta(page, pageSize, rows.length));
  }),

  http.patch("/api/notifications/:id/read", async ({ params }) => {
    await delay(MOCK_DELAY);

    const updated = markMockCustomerNotificationRead(String(params.id));
    if (!updated) return fail(404, "NOT_FOUND", "Notifikasi tidak ditemukan.");

    return ok(updated);
  }),

  http.get("/api/admin/bookings", async ({ request }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const status = url.searchParams.get("status");
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    let rows = [...mockAdminBookings];
    if (status) rows = rows.filter((r) => r.bookingStatus === status);
    if (search) rows = rows.filter((r) => [r.code, r.customerName, r.phone, r.queueCode ?? ""].some((v) => v.toLowerCase().includes(search)));
    return okPage(paginate(rows, page, pageSize), pageMeta(page, pageSize, rows.length));
  }),

  http.get("/api/admin/bookings/:code", async ({ params }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    const row = mockAdminBookings.find((r) => r.code === String(params.code));
    if (!row) return fail(404, "NOT_FOUND", "Booking tidak ditemukan.");
    return ok(row);
  }),

  http.post("/api/admin/bookings/:code/:action", async ({ params }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    if (!canManage(profile)) return forbidden();
    const row = mockAdminBookings.find((r) => r.code === String(params.code));
    if (!row) return fail(404, "NOT_FOUND", "Booking tidak ditemukan.");
    const action = String(params.action);
    if (action === "check-in") { row.bookingStatus = "CHECK_IN"; row.status = "MENUNGGU"; }
    else if (action === "cancel") { row.bookingStatus = "DIBATALKAN"; row.status = "DIBATALKAN"; }
    else if (action === "no-show") { row.bookingStatus = "NO_SHOW"; row.status = "NO_SHOW"; }
    else return fail(400, "VALIDATION_ERROR", "Aksi tidak dikenal.");
    row.updatedAt = new Date().toISOString();
    return ok(row);
  }),

  http.get("/api/admin/customers", async ({ request }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    const url = new URL(request.url);
    const { page, pageSize } = readPageParams(url);
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    let rows = mockAdminCustomers.map(toCustomerRow);
    if (search) rows = rows.filter((r) => [r.name, r.phone, r.email ?? ""].some((v) => v.toLowerCase().includes(search)));
    return okPage(paginate(rows, page, pageSize), pageMeta(page, pageSize, rows.length));
  }),

  http.get("/api/admin/customers/:id", async ({ params }) => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (!profile) return unauthorized();
    const row = mockAdminCustomers.find((r) => r.id === String(params.id));
    if (!row) return fail(404, "NOT_FOUND", "Customer tidak ditemukan.");
    return ok(row);
  }),
];
