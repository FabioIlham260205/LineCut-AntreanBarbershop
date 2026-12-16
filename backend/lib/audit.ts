import type { DbClient } from "@/db";
import { auditLogs } from "@/db/schema";

export type AuditInput = {
  actorType: "SYSTEM" | "PROFILE" | "CUSTOMER";
  actorId?: string | null;
  actorName?: string | null;
  category: string;
  action: string;
  entityType?: string | null;
  entityId?: string | null;
  description?: string | null;
  oldValues?: unknown;
  newValues?: unknown;
};

export async function writeAudit(
  client: DbClient,
  input: AuditInput,
): Promise<void> {
  await client.insert(auditLogs).values({
    actorType: input.actorType,
    actorId: input.actorId ?? null,
    actorName: input.actorName ?? null,
    category: input.category,
    action: input.action,
    entityType: input.entityType ?? null,
    entityId: input.entityId ?? null,
    description: input.description ?? null,
    oldValues: input.oldValues ?? null,
    newValues: input.newValues ?? null,
  });
}
