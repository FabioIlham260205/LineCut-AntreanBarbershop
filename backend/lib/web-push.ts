import webpush from "web-push";

import { ApiError } from "./errors";

export type WebPushPayload = {
  title: string;
  body: string;
  url: string;
  tag: string;
};

export type WebPushSubscription = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
};

export type WebPushResult =
  | { ok: true }
  | { ok: false; expired: boolean; reason: string };

type VapidConfig = {
  publicKey: string;
  privateKey: string;
  subject: string;
};

function readVapidConfig(): VapidConfig | null {
  const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim();

  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

export function isWebPushConfigured(): boolean {
  return readVapidConfig() !== null;
}

export function getVapidPublicKey(): string {
  const config = readVapidConfig();
  if (!config) {
    throw new ApiError(
      500,
      "CONFIG_ERROR",
      "Web Push belum dikonfigurasi (VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT).",
    );
  }
  return config.publicKey;
}

export function isExpiredPushStatus(statusCode: number | undefined): boolean {
  return statusCode === 404 || statusCode === 410;
}

export function buildPushPayload(input: {
  id: string;
  title: string;
  message: string;
}): WebPushPayload {
  return {
    title: input.title,
    body: input.message,
    url: "/my/notifications",
    tag: input.id,
  };
}

export async function sendWebPush(
  subscription: WebPushSubscription,
  payload: WebPushPayload,
): Promise<WebPushResult> {
  const config = readVapidConfig();
  if (!config) {
    return { ok: false, expired: false, reason: "Web Push belum dikonfigurasi." };
  }

  try {
    webpush.setVapidDetails(config.subject, config.publicKey, config.privateKey);
    await webpush.sendNotification(subscription, JSON.stringify(payload), {
      TTL: 60 * 60,
    });
    return { ok: true };
  } catch (error) {
    const statusCode =
      typeof (error as { statusCode?: unknown })?.statusCode === "number"
        ? (error as { statusCode: number }).statusCode
        : undefined;

    return {
      ok: false,
      expired: isExpiredPushStatus(statusCode),
      reason: error instanceof Error ? error.message : "Gagal mengirim Web Push.",
    };
  }
}
