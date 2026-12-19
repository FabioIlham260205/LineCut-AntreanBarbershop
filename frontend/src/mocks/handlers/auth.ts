import { delay, http } from "msw";
import {
  currentMockCustomer,
  currentMockProfile,
  loginMockCustomer,
  loginMockProfile,
  logoutMockProfile,
  registerMockCustomer,
} from "@/mocks/admin-data";
import { fail, MOCK_DELAY, ok } from "./shared";

interface LoginBody { email?: unknown; password?: unknown; identifier?: unknown; name?: unknown; phone?: unknown; token?: unknown; newPassword?: unknown; }

export const authHandlers = [
  http.post("/api/auth/admin/login", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (typeof body.email !== "string" || typeof body.password !== "string") {
      return fail(400, "VALIDATION_ERROR", "Email dan kata sandi wajib diisi.");
    }
    const result = loginMockProfile(body.email, body.password);
    if (result === "INVALID_CREDENTIALS") return fail(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    if (result === "ACCOUNT_INACTIVE") return fail(403, "ACCOUNT_INACTIVE", "Akun ini sedang dinonaktifkan.");
    if (result === "FORBIDDEN") return fail(403, "FORBIDDEN", "Akun ini tidak memiliki akses admin console.");
    return ok(result);
  }),

  http.post("/api/auth/customer/login", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (typeof body.identifier !== "string" || typeof body.password !== "string") {
      return fail(400, "VALIDATION_ERROR", "Email/HP dan kata sandi wajib diisi.");
    }
    const result = loginMockCustomer(body.identifier, body.password);
    if (result === "INVALID_CREDENTIALS") return fail(401, "INVALID_CREDENTIALS", "Email/HP atau kata sandi salah.");
    return ok(result);
  }),

  http.post("/api/auth/customer/register", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (typeof body.name !== "string" || typeof body.phone !== "string" || typeof body.email !== "string" || typeof body.password !== "string") {
      return fail(400, "VALIDATION_ERROR", "Nama, nomor HP, email, dan kata sandi wajib diisi.");
    }
    const result = registerMockCustomer({ name: body.name, phone: body.phone, email: body.email, password: body.password });
    if (result === "EMAIL_USED") return fail(409, "EMAIL_ALREADY_USED", "Email sudah terdaftar.");
    if (result === "PHONE_USED") return fail(409, "PHONE_ALREADY_USED", "Nomor HP sudah terdaftar.");
    return ok(result);
  }),

  http.post("/api/auth/customer/forgot-password", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (typeof body.email !== "string" || !body.email.trim()) {
      return fail(400, "VALIDATION_ERROR", "Email wajib diisi.");
    }
    // Selalu balas sukses agar tidak bocorkan keberadaan email.
    return ok({ accepted: true });
  }),

  http.post("/api/auth/customer/reset-password", async ({ request }) => {
    await delay(MOCK_DELAY);
    const body = (await request.json().catch(() => ({}))) as LoginBody;
    if (typeof body.token !== "string" || typeof body.newPassword !== "string" || body.newPassword.length < 6) {
      return fail(400, "VALIDATION_ERROR", "Token dan kata sandi baru wajib diisi.");
    }
    if (body.token === "expired") return fail(400, "TOKEN_INVALID", "Token reset tidak valid atau kedaluwarsa.");
    return ok({ reset: true });
  }),

  http.get("/api/auth/me", async () => {
    await delay(MOCK_DELAY);
    const profile = currentMockProfile();
    if (profile) return ok({ kind: "PROFILE", profile });
    const customer = currentMockCustomer();
    if (customer) return ok({ kind: "CUSTOMER", customer });
    return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
  }),

  http.post("/api/auth/logout", async () => {
    await delay(MOCK_DELAY);
    logoutMockProfile();
    return ok({ loggedOut: true });
  }),
];
