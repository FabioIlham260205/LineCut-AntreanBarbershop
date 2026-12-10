import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  lt,
  or,
} from "drizzle-orm";

import { db } from "@/db";
import {
  auditLogs,
  barbers,
  bookings,
  customers,
  profiles,
  queues,
  systemSettings,
  type Profile,
} from "@/db/schema";
import { writeAudit } from "@/lib/audit";
import { hashPassword, type SessionPayload } from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import type { Pagination } from "@/lib/pagination";
import { paginated } from "@/lib/pagination";
import {
  DEFAULT_SETTINGS,
  getSettings,
  SETTINGS_SCHEMAS,
  validateSettingsPatch,
  type SettingsKey,
  type SettingsMap,
} from "@/lib/settings";
import { jakartaDayRange, jakartaRange, todayJakarta } from "@/lib/time";
import type { z } from "zod";
import type { adminCreateSchema, adminUpdateSchema } from "@/lib/validation";
import { getAdminReports } from "./admin.service";

type AdminCreateInput = z.infer<typeof adminCreateSchema>;
type AdminUpdateInput = z.infer<typeof adminUpdateSchema>;

function withoutPassword<T extends { passwordHash?: string | null }>(row: T) {
  const { passwordHash: _passwordHash, ...rest } = row;
  return rest;
}

export async function getSuperAdminDashboard() {
  const [adminRow, barberRow, customerRow, bookingRow, queueRow] =
    await Promise.all([
      db
        .select({ total: count() })
        .from(profiles)
        .where(and(eq(profiles.role, "ADMIN"), eq(profiles.isActive, true))),
      db.select({ total: count() }).from(barbers),
      db.select({ total: count() }).from(customers),
      db.select({ total: count() }).from(bookings),
      db.select({ total: count() }).from(queues),
    ]);

  const activity = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(10);

  return {
    totals: {
      admins: adminRow[0].total,
      barbers: barberRow[0].total,
      customers: customerRow[0].total,
      bookings: bookingRow[0].total,
      queues: queueRow[0].total,
    },
    activity,
  };
}

export async function listAdmins() {
  const today = jakartaDayRange(todayJakarta()).start;

  const rows = await db
    .select({
      profile: profiles,
      actionsToday: count(auditLogs.id),
    })
    .from(profiles)
    .leftJoin(
      auditLogs,
      and(eq(auditLogs.actorId, profiles.id), gte(auditLogs.createdAt, today)),
    )
    .where(eq(profiles.role, "ADMIN"))
    .groupBy(profiles.id)
    .orderBy(asc(profiles.fullName));

  return rows.map((row) => ({
    ...withoutPassword(row.profile),
    actionsToday: row.actionsToday,
  }));
}

export async function getAdminDetail(id: string) {
  const [existing] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, id), eq(profiles.role, "ADMIN")))
    .limit(1);

  if (!existing) throw ApiError.notFound("Admin tidak ditemukan.");

  let createdByName: string | null = null;
  if (existing.createdBy) {
    const [creator] = await db
      .select({ fullName: profiles.fullName })
      .from(profiles)
      .where(eq(profiles.id, existing.createdBy))
      .limit(1);
    createdByName = creator?.fullName ?? null;
  }

  const today = jakartaDayRange(todayJakarta()).start;
  const [actions] = await db
    .select({ total: count() })
    .from(auditLogs)
    .where(and(eq(auditLogs.actorId, id), gte(auditLogs.createdAt, today)));

  return {
    ...withoutPassword(existing),
    createdByName,
    actionsToday: actions.total,
  };
}

export async function createAdmin(
  input: AdminCreateInput,
  actor: SessionPayload,
) {
  const [existing] = await db
    .select({ id: profiles.id })
    .from(profiles)
    .where(eq(profiles.email, input.email))
    .limit(1);

  if (existing) throw ApiError.conflict("EMAIL_USED", "Email sudah terdaftar.");

  const passwordHash = await hashPassword(input.password);

  const [created] = await db
    .insert(profiles)
    .values({
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      role: "ADMIN",
      shift: input.shift ?? null,
      isActive: true,
      createdBy: actor.sub,
    })
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "ADMIN",
    action: "CREATE",
    entityType: "profile",
    entityId: created.id,
    description: `Membuat akun admin ${created.fullName}.`,
  });

  return withoutPassword(created);
}

export async function updateAdmin(
  id: string,
  input: AdminUpdateInput,
  actor: SessionPayload,
) {
  const [existing] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, id), eq(profiles.role, "ADMIN")))
    .limit(1);

  if (!existing) throw ApiError.notFound("Admin tidak ditemukan.");

  if (input.email && input.email !== existing.email) {
    const [used] = await db
      .select({ id: profiles.id })
      .from(profiles)
      .where(eq(profiles.email, input.email))
      .limit(1);
    if (used) throw ApiError.conflict("EMAIL_USED", "Email sudah terdaftar.");
  }

  const passwordHash = input.password
    ? await hashPassword(input.password)
    : undefined;

  const [updated] = await db
    .update(profiles)
    .set({
      ...(input.fullName !== undefined ? { fullName: input.fullName } : {}),
      ...(input.email !== undefined ? { email: input.email } : {}),
      ...(input.shift !== undefined ? { shift: input.shift } : {}),
      ...(passwordHash !== undefined ? { passwordHash } : {}),
      updatedAt: new Date(),
    })
    .where(eq(profiles.id, id))
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "ADMIN",
    action: "UPDATE",
    entityType: "profile",
    entityId: id,
    description: `Memperbarui akun admin ${updated.fullName}.`,
    oldValues: withoutPassword(existing),
    newValues: withoutPassword(updated),
  });

  return withoutPassword(updated);
}

export async function setAdminStatus(
  id: string,
  isActive: boolean,
  actor: SessionPayload,
) {
  if (id === actor.sub && !isActive) {
    throw ApiError.conflict("SELF_DEACTIVATE", "Anda tidak dapat menonaktifkan akun sendiri.");
  }

  const [existing] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.id, id), eq(profiles.role, "ADMIN")))
    .limit(1);

  if (!existing) throw ApiError.notFound("Admin tidak ditemukan.");

  if (!isActive) {
    const [active] = await db
      .select({ total: count() })
      .from(profiles)
      .where(and(eq(profiles.role, "ADMIN"), eq(profiles.isActive, true)));
    if (active.total <= 1) {
      throw ApiError.conflict(
        "LAST_ADMIN",
        "Minimal harus ada satu akun admin yang aktif.",
      );
    }
  }

  const [updated] = await db
    .update(profiles)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(profiles.id, id))
    .returning();

  await writeAudit(db, {
    actorType: "PROFILE",
    actorId: actor.sub,
    actorName: actor.name,
    category: "ADMIN",
    action: isActive ? "ACTIVATE" : "DEACTIVATE",
    entityType: "profile",
    entityId: id,
    description: `${isActive ? "Mengaktifkan" : "Menonaktifkan"} akun admin ${existing.fullName}.`,
    oldValues: { isActive: existing.isActive },
    newValues: { isActive },
  });

  return withoutPassword(updated);
}

export async function getMonitoring(input: {
  category?: string;
  actor?: string;
  search?: string;
  from?: string;
  to?: string;
  pagination: Pagination;
}) {
  const conditions = [];

  if (input.category) conditions.push(eq(auditLogs.category, input.category));
  if (input.actor) conditions.push(ilike(auditLogs.actorName, `%${input.actor}%`));
  if (input.search) {
    const term = `%${input.search}%`;
    conditions.push(
      or(ilike(auditLogs.description, term), ilike(auditLogs.action, term))!,
    );
  }

  if (input.from && input.to) {
    const range = jakartaRange(input.from, input.to);
    conditions.push(gte(auditLogs.createdAt, range.start));
    conditions.push(lt(auditLogs.createdAt, range.end));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [totalRow] = await db
    .select({ total: count() })
    .from(auditLogs)
    .where(where);

  const rows = await db
    .select()
    .from(auditLogs)
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(input.pagination.pageSize)
    .offset(input.pagination.offset);

  return paginated(rows, totalRow.total, input.pagination);
}

export async function updateSettings(
  patch: Record<string, unknown>,
  actor: SessionPayload,
): Promise<SettingsMap> {
  const parsed = validateSettingsPatch(patch);

  await db.transaction(async (tx) => {
    for (const [key, value] of Object.entries(parsed)) {
      await tx
        .insert(systemSettings)
        .values({
          key,
          value: value as object,
          updatedBy: actor.sub,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: systemSettings.key,
          set: { value: value as object, updatedBy: actor.sub, updatedAt: new Date() },
        });

      await writeAudit(tx, {
        actorType: "PROFILE",
        actorId: actor.sub,
        actorName: actor.name,
        category: "SETTINGS",
        action: "UPDATE",
        entityType: "system_setting",
        entityId: null,
        description: `Memperbarui pengaturan ${key}.`,
        newValues: value,
      });
    }
  });

  return getSettings();
}

export async function getSettingsForAdmin(): Promise<SettingsMap> {
  return getSettings();
}

export async function seedDefaultSettings() {
  for (const key of Object.keys(DEFAULT_SETTINGS) as SettingsKey[]) {
    const schema = SETTINGS_SCHEMAS[key];
    const value = schema.parse(DEFAULT_SETTINGS[key]);
    await db
      .insert(systemSettings)
      .values({ key, value: value as object })
      .onConflictDoNothing();
  }
}

export async function getSuperAdminReports(from: string, to: string) {
  return getAdminReports(from, to);
}

export type AdminRow = Omit<Profile, "passwordHash">;
