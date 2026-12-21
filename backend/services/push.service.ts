import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { isWebPushConfigured } from "@/lib/web-push";
import { ApiError } from "@/lib/errors";

export async function savePushSubscription(
  customerId: string,
  input: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
  },
  userAgent: string | null,
) {
  if (!isWebPushConfigured()) {
    throw new ApiError(
      500,
      "CONFIG_ERROR",
      "Web Push belum dikonfigurasi di server.",
    );
  }

  const [row] = await db
    .insert(pushSubscriptions)
    .values({
      customerId,
      endpoint: input.endpoint,
      p256dh: input.keys.p256dh,
      auth: input.keys.auth,
      userAgent: userAgent ? userAgent.slice(0, 500) : null,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        customerId,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: userAgent ? userAgent.slice(0, 500) : null,
        updatedAt: new Date(),
      },
    })
    .returning({ id: pushSubscriptions.id });

  return { id: row.id };
}

export async function removePushSubscription(
  customerId: string,
  endpoint: string,
): Promise<void> {
  await db
    .delete(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.customerId, customerId),
        eq(pushSubscriptions.endpoint, endpoint),
      ),
    );
}
