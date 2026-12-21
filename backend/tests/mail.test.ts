import assert from "node:assert/strict";
import test from "node:test";

import { assertMailConfigured, buildPasswordResetUrl } from "../lib/mail";
import { ApiError } from "../lib/errors";

test("tautan reset memakai origin frontend pertama dan token ter-encode", () => {
  const env = process.env as Record<string, string | undefined>;
  const originalOrigin = env.FRONTEND_ORIGIN;

  try {
    env.FRONTEND_ORIGIN = "https://linecut.example.com/, http://localhost:5173";
    assert.equal(
      buildPasswordResetUrl("a b+c"),
      "https://linecut.example.com/reset-password?token=a%20b%2Bc",
    );
  } finally {
    if (originalOrigin === undefined) delete env.FRONTEND_ORIGIN;
    else env.FRONTEND_ORIGIN = originalOrigin;
  }
});

test("SMTP yang belum dikonfigurasi menghasilkan CONFIG_ERROR", () => {
  const env = process.env as Record<string, string | undefined>;
  const original = {
    host: env.SMTP_HOST,
    from: env.MAIL_FROM,
    legacyFrom: env.SMTP_FROM,
    origin: env.FRONTEND_ORIGIN,
  };

  try {
    delete env.SMTP_HOST;
    delete env.MAIL_FROM;
    delete env.SMTP_FROM;
    env.FRONTEND_ORIGIN = "http://localhost:5173";

    assert.throws(
      () => assertMailConfigured(),
      (error: unknown) => error instanceof ApiError && error.code === "CONFIG_ERROR",
    );
  } finally {
    for (const [key, value] of Object.entries({
      SMTP_HOST: original.host,
      MAIL_FROM: original.from,
      SMTP_FROM: original.legacyFrom,
      FRONTEND_ORIGIN: original.origin,
    })) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  }
});
