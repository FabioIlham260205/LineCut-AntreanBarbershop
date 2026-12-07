import { api } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { ApiError } from "@/types/api";
import type { AdminLoginResult, MeResponse } from "@/types/auth";

/**
 * `GET /auth/me` answers 401 for guests, which is a normal state, not a
 * failure. Everything else is rethrown so the UI can show a real error.
 */
export async function fetchMe(): Promise<MeResponse | null> {
  try {
    const response = await api.get<MeResponse>(endpoints.auth.me);
    return response.data;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
      return null;
    }
    throw error;
  }
}

export async function loginAdmin(
  email: string,
  password: string,
): Promise<AdminLoginResult> {
  const response = await api.post<AdminLoginResult>(endpoints.auth.adminLogin, {
    email,
    password,
  });
  return response.data;
}

export async function logoutSession(): Promise<void> {
  await api.post(endpoints.auth.logout);
}
