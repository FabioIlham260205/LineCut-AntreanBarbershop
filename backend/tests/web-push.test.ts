import assert from "node:assert/strict";
import test from "node:test";

import {
  buildPushPayload,
  isExpiredPushStatus,
  isWebPushConfigured,
} from "../lib/web-push";

test("payload push membawa judul, isi, tag, dan URL notifikasi", () => {
  const payload = buildPushPayload({
    id: "notif-1",
    title: "Giliran Dipanggil",
    message: "Silakan menuju kursi 1.",
  });

  assert.deepEqual(payload, {
    title: "Giliran Dipanggil",
    body: "Silakan menuju kursi 1.",
    url: "/my/notifications",
    tag: "notif-1",
  });
});

test("subscription kedaluwarsa dikenali dari status 404/410", () => {
  assert.equal(isExpiredPushStatus(404), true);
  assert.equal(isExpiredPushStatus(410), true);
  assert.equal(isExpiredPushStatus(400), false);
  assert.equal(isExpiredPushStatus(undefined), false);
});

test("web push dianggap belum dikonfigurasi jika env VAPID tidak lengkap", () => {
  const env = process.env as Record<string, string | undefined>;
  const original = {
    publicKey: env.VAPID_PUBLIC_KEY,
    privateKey: env.VAPID_PRIVATE_KEY,
    subject: env.VAPID_SUBJECT,
  };

  try {
    delete env.VAPID_PUBLIC_KEY;
    delete env.VAPID_PRIVATE_KEY;
    delete env.VAPID_SUBJECT;
    assert.equal(isWebPushConfigured(), false);

    env.VAPID_PUBLIC_KEY = "public";
    env.VAPID_PRIVATE_KEY = "private";
    env.VAPID_SUBJECT = "mailto:test@example.com";
    assert.equal(isWebPushConfigured(), true);
  } finally {
    for (const [key, value] of Object.entries({
      VAPID_PUBLIC_KEY: original.publicKey,
      VAPID_PRIVATE_KEY: original.privateKey,
      VAPID_SUBJECT: original.subject,
    })) {
      if (value === undefined) delete env[key];
      else env[key] = value;
    }
  }
});
