import assert from "node:assert/strict";
import test from "node:test";

import { ApiError } from "../lib/errors";
import { assertRateLimit, clientIp } from "../lib/rate-limit";

test("pembatasan menolak setelah 10 percobaan dan memisahkan tiap kunci", () => {
  const key = `test-${Date.now()}`;

  for (let i = 0; i < 10; i += 1) {
    assert.doesNotThrow(() => assertRateLimit(key));
  }

  assert.throws(
    () => assertRateLimit(key),
    (error: unknown) => error instanceof ApiError && error.status === 429,
  );
  assert.doesNotThrow(() => assertRateLimit(`${key}-lain`));
});

test("clientIp memakai alamat pertama dari x-forwarded-for", () => {
  const request = new Request("http://localhost/api", {
    headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" },
  });

  assert.equal(clientIp(request), "203.0.113.7");
  assert.equal(clientIp(new Request("http://localhost/api")), "local");
});
