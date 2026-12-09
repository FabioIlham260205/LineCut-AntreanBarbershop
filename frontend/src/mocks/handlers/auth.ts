import { delay, http } from "msw";
import {
  currentMockProfile,
  loginMockProfile,
  logoutMockProfile,
} from "@/mocks/admin-data";
import { fail, MOCK_DELAY, ok } from "./shared";

interface LoginBody {
  email?: unknown;
  password?: unknown;
}

export const authHandlers = [
  http.post("/api/auth/admin/login", async ({ request }) => {
    await delay(MOCK_DELAY);

    const body = (await request.json().catch(() => ({}))) as LoginBody;

    if (typeof body.email !== "string" || typeof body.password !== "string") {
      return fail(400, "VALIDATION_ERROR", "Email dan kata sandi wajib diisi.");
    }

    const result = loginMockProfile(body.email, body.password);

    if (result === "INVALID_CREDENTIALS") {
      return fail(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
    }

    if (result === "ACCOUNT_INACTIVE") {
      return fail(403, "ACCOUNT_INACTIVE", "Akun ini sedang dinonaktifkan.");
    }

    if (result === "FORBIDDEN") {
      return fail(403, "FORBIDDEN", "Akun ini tidak memiliki akses admin console.");
    }

    return ok(result);
  }),

  http.get("/api/auth/me", async () => {
    await delay(MOCK_DELAY);

    const profile = currentMockProfile();

    if (!profile) {
      return fail(401, "UNAUTHORIZED", "Sesi tidak ditemukan.");
    }

    return ok({ kind: "PROFILE", profile });
  }),

  http.post("/api/auth/logout", async () => {
    await delay(MOCK_DELAY);
    logoutMockProfile();
    return ok({ loggedOut: true });
  }),
];
