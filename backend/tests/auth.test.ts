import assert from "node:assert/strict";
import test from "node:test";

import {
  SESSION_COOKIE,
  requireRoles,
  requireSession,
  signSession,
  verifySession,
} from "../lib/auth";
import { ApiError } from "../lib/errors";
import type { SessionRole } from "../lib/auth";

process.env.JWT_SECRET = "test-secret-with-at-least-32-characters";

async function requestFor(role: SessionRole): Promise<Request> {
  const token = await signSession({
    sub: "user-uji",
    kind: "PROFILE",
    role,
    name: "Uji",
  });

  return new Request("http://localhost/api", {
    headers: { cookie: `${SESSION_COOKIE}=${token}` },
  });
}

test("guard admin menerima ADMIN dan SUPER_ADMIN", async () => {
  const roles = ["ADMIN", "SUPER_ADMIN"] as const;
  for (const role of roles) {
    const session = await requireRoles(await requestFor(role), [...roles]);
    assert.equal(session.role, role);
  }
});

test("guard admin menolak STAFF dan CUSTOMER", async () => {
  for (const role of ["STAFF", "CUSTOMER"] as const) {
    await assert.rejects(
      async () => requireRoles(await requestFor(role), ["ADMIN", "SUPER_ADMIN"]),
      (error: unknown) => error instanceof ApiError && error.status === 403,
    );
  }
});

test("token rusak tidak menghasilkan sesi", async () => {
  assert.equal(await verifySession("bukan-jwt"), null);
  await assert.rejects(
    () =>
      requireSession(
        new Request("http://localhost/api", {
          headers: { cookie: `${SESSION_COOKIE}=bukan-jwt` },
        }),
      ),
    (error: unknown) => error instanceof ApiError && error.status === 401,
  );
});
