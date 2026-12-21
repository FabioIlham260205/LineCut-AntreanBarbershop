import { AxiosError, AxiosHeaders } from "axios";
import type { AxiosAdapter } from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { api } from "@/lib/api/client";
import { ApiError } from "@/types/api";

const originalAdapter = api.defaults.adapter;

function respondWith(status: number, body: unknown): void {
  const adapter: AxiosAdapter = async (config) => {
    const response = {
      status,
      statusText: status >= 400 ? "Error" : "OK",
      headers: new AxiosHeaders(),
      config,
      data: body,
    };

    if (status >= 400) {
      throw new AxiosError("request failed", undefined, config, undefined, response);
    }
    return response;
  };
  api.defaults.adapter = adapter;
}

afterEach(() => {
  api.defaults.adapter = originalAdapter;
});

describe("api client", () => {
  it("membuka envelope data dan meta", async () => {
    respondWith(200, { data: [{ code: "LC-2026-001" }], meta: { total: 1 } });

    const response = await api.get("/api/bookings");

    expect(response.data).toEqual([{ code: "LC-2026-001" }]);
    expect((response as unknown as { meta?: unknown }).meta).toEqual({ total: 1 });
  });

  it("menerjemahkan error envelope ke ApiError", async () => {
    respondWith(404, {
      error: { code: "NOT_FOUND", message: "Kode tidak ditemukan.", details: null },
    });

    await expect(api.get("/api/bookings/LC-SALAH")).rejects.toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Kode tidak ditemukan.",
    });
  });

  it("memancarkan event saat 401", async () => {
    respondWith(401, { error: { code: "UNAUTHORIZED", message: "Sesi habis." } });
    const listener = vi.fn();
    window.addEventListener("linecut:unauthorized", listener);

    try {
      await expect(api.get("/api/auth/me")).rejects.toBeInstanceOf(ApiError);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener("linecut:unauthorized", listener);
    }
  });
});
