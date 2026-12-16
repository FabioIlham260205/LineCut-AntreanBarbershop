import assert from "node:assert/strict";
import test from "node:test";

import { verifyCronSecret } from "../lib/cron";
import { ApiError } from "../lib/errors";

const env = process.env as Record<string, string | undefined>;
const originalSecret = env.CRON_SECRET;
const originalNodeEnv = env.NODE_ENV;

function restoreEnv(): void {
  if (originalSecret === undefined) delete env.CRON_SECRET;
  else env.CRON_SECRET = originalSecret;
  if (originalNodeEnv === undefined) delete env.NODE_ENV;
  else env.NODE_ENV = originalNodeEnv;
}

test("dev tanpa secret boleh dipanggil, production tanpa secret ditolak", () => {
  delete env.CRON_SECRET;
  try {
    env.NODE_ENV = "development";
    assert.doesNotThrow(() => verifyCronSecret(new Request("http://localhost/api/cron")));

    env.NODE_ENV = "production";
    assert.throws(
      () => verifyCronSecret(new Request("http://localhost/api/cron")),
      (error: unknown) => error instanceof ApiError && error.code === "CONFIG_ERROR",
    );
  } finally {
    restoreEnv();
  }
});

test("cron menerima secret yang benar dan menolak yang salah", () => {
  env.CRON_SECRET = "rahasia-cron-uji";
  try {
    assert.doesNotThrow(() =>
      verifyCronSecret(
        new Request("http://localhost/api/cron", {
          headers: { authorization: "Bearer rahasia-cron-uji" },
        }),
      ),
    );
    assert.doesNotThrow(() =>
      verifyCronSecret(new Request("http://localhost/api/cron?secret=rahasia-cron-uji")),
    );
    assert.throws(
      () =>
        verifyCronSecret(
          new Request("http://localhost/api/cron", {
            headers: { authorization: "Bearer salah" },
          }),
        ),
      (error: unknown) => error instanceof ApiError && error.status === 401,
    );
  } finally {
    restoreEnv();
  }
});
