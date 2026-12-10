import { randomBytes } from "node:crypto";

import { sql } from "drizzle-orm";

import type { DbClient } from "@/db";
import { counters } from "@/db/schema";

export type CounterScope = "QUEUE_DAILY" | "BOOKING_YEARLY";

/**
 * Atomically increments a named counter and returns the new value.
 * Must be called inside a transaction when combined with an insert.
 */
export async function nextCounter(
  client: DbClient,
  scope: CounterScope,
  period: string,
): Promise<number> {
  const [row] = await client
    .insert(counters)
    .values({ scope, period, lastNumber: 1 })
    .onConflictDoUpdate({
      target: [counters.scope, counters.period],
      set: {
        lastNumber: sql`${counters.lastNumber} + 1`,
        updatedAt: new Date(),
      },
    })
    .returning({ lastNumber: counters.lastNumber });

  return row.lastNumber;
}

export function formatQueueCode(queueNumber: number): string {
  return `A-${String(queueNumber).padStart(3, "0")}`;
}

export function formatBookingCode(year: number, number: number): string {
  return `LC-${year}-${String(number).padStart(3, "0")}`;
}

export function randomTrackingCode(): string {
  return `TRK-${randomBytes(6).toString("hex").toUpperCase()}`;
}
