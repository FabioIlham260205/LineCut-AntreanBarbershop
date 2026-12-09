import { delay, http } from "msw";
import {
  createMockAdmin,
  currentMockProfile,
  getMockAdminDetail,
  listMockAdmins,
  mockSettings,
  setMockAdminStatus,
  updateMockAdmin,
  updateMockSettings,
} from "@/mocks/admin-data";
import type { AdminAccountInput } from "@/types/admin";
import type { SettingsMap } from "@/types/settings";
import { created, fail, MOCK_DELAY, ok } from "./shared";

function unauthorized() {
  return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
}

function forbidden() {
  return fail(403, "FORBIDDEN", "Kamu tidak punya akses ke halaman ini.");
}

function requireSuperAdmin() {
  const profile = currentMockProfile();
  if (!profile) return { profile: null, response: unauthorized() };
  if (profile.role !== "SUPER_ADMIN") return { profile: null, response: forbidden() };
  return { profile, response: null };
}

export const superAdminHandlers = [
  http.get("/api/super-admin/admins", async () => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    return ok(listMockAdmins());
  }),

  http.post("/api/super-admin/admins", async ({ request }) => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    const body = (await request.json().catch(() => ({}))) as Partial<AdminAccountInput>;

    if (
      typeof body.fullName !== "string" ||
      body.fullName.trim().length < 2 ||
      typeof body.email !== "string" ||
      typeof body.password !== "string" ||
      body.password.length < 8
    ) {
      return fail(
        400,
        "VALIDATION_ERROR",
        "Nama, email, dan kata sandi minimal 8 karakter wajib diisi.",
      );
    }

    const result = createMockAdmin(
      {
        fullName: body.fullName.trim(),
        email: body.email.trim(),
        password: body.password,
        shift: body.shift ?? null,
      },
      guard.profile.fullName,
    );

    if ("error" in result) {
      return fail(409, "EMAIL_USED", "Email sudah terdaftar.");
    }

    return created(result);
  }),

  http.get("/api/super-admin/admins/:id", async ({ params }) => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    const detail = getMockAdminDetail(String(params.id));
    if (!detail) return fail(404, "NOT_FOUND", "Admin tidak ditemukan.");

    return ok(detail);
  }),

  http.patch("/api/super-admin/admins/:id", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    const body = (await request.json().catch(() => ({}))) as Partial<AdminAccountInput>;
    const result = updateMockAdmin(String(params.id), body);

    if ("error" in result) {
      if (result.error === "EMAIL_USED") {
        return fail(409, "EMAIL_USED", "Email sudah terdaftar.");
      }
      return fail(404, "NOT_FOUND", "Admin tidak ditemukan.");
    }

    return ok(result);
  }),

  http.patch("/api/super-admin/admins/:id/status", async ({ params, request }) => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    const body = (await request.json().catch(() => ({}))) as { isActive?: unknown };
    if (typeof body.isActive !== "boolean") {
      return fail(400, "VALIDATION_ERROR", "Status admin tidak valid.");
    }

    const updated = setMockAdminStatus(String(params.id), body.isActive);
    if (!updated) return fail(404, "NOT_FOUND", "Admin tidak ditemukan.");

    return ok(updated);
  }),

  http.get("/api/super-admin/settings", async () => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    return ok(mockSettings);
  }),

  http.put("/api/super-admin/settings", async ({ request }) => {
    await delay(MOCK_DELAY);

    const guard = requireSuperAdmin();
    if (!guard.profile) return guard.response;

    const body = (await request.json().catch(() => ({}))) as {
      settings?: Partial<SettingsMap>;
    };

    if (!body.settings || typeof body.settings !== "object") {
      return fail(400, "VALIDATION_ERROR", "Pengaturan tidak valid.");
    }

    return ok(updateMockSettings(body.settings));
  }),
];
