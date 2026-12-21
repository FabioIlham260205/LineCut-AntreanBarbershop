import { and, eq, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import {
  customers,
  passwordResetTokens,
  profiles,
  type Customer,
  type Profile,
} from "@/db/schema";
import {
  hashPassword,
  randomToken,
  sha256,
  verifyPassword,
  type SessionPayload,
} from "@/lib/auth";
import { ApiError } from "@/lib/errors";
import { assertMailConfigured, sendPasswordResetEmail } from "@/lib/mail";
import { addMinutes } from "@/lib/time";
import { phoneSchema } from "@/lib/validation";
import type { CustomerRegisterInput } from "@/lib/validation";

export type PublicCustomer = Omit<Customer, "passwordHash">;
export type PublicProfile = Omit<Profile, "passwordHash">;

function publicCustomer(customer: Customer): PublicCustomer {
  const { passwordHash: _passwordHash, ...rest } = customer;
  return rest;
}

function publicProfile(profile: Profile): PublicProfile {
  const { passwordHash: _passwordHash, ...rest } = profile;
  return rest;
}

export async function registerCustomer(input: CustomerRegisterInput) {
  const existing = await db
    .select({ id: customers.id })
    .from(customers)
    .where(or(eq(customers.email, input.email), eq(customers.phone, input.phone)))
    .limit(1);

  if (existing[0]) {
    throw ApiError.conflict(
      "ACCOUNT_EXISTS",
      "Email atau nomor telepon sudah terdaftar.",
    );
  }

  const passwordHash = await hashPassword(input.password);
  const [customer] = await db
    .insert(customers)
    .values({
      name: input.name,
      phone: input.phone,
      email: input.email,
      passwordHash,
      isRegistered: true,
      hairNotes: input.hairNotes ?? null,
    })
    .returning();

  return {
    customer: publicCustomer(customer),
    session: {
      sub: customer.id,
      kind: "CUSTOMER",
      role: "CUSTOMER",
      name: customer.name,
      email: customer.email ?? undefined,
    } satisfies SessionPayload,
  };
}

export async function loginCustomer(identifier: string, password: string) {
  const isEmail = identifier.includes("@");
  let customer: Customer | undefined;

  if (isEmail) {
    [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, identifier.toLowerCase()))
      .limit(1);
  } else {
    const parsedPhone = phoneSchema.safeParse(identifier);
    if (parsedPhone.success) {
      [customer] = await db
        .select()
        .from(customers)
        .where(eq(customers.phone, parsedPhone.data))
        .limit(1);
    }
  }

  if (!customer?.passwordHash) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Email/nomor HP atau kata sandi salah.");
  }

  const valid = await verifyPassword(password, customer.passwordHash);
  if (!valid) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Email/nomor HP atau kata sandi salah.");
  }

  await db
    .update(customers)
    .set({ lastLoginAt: new Date() })
    .where(eq(customers.id, customer.id));

  return {
    customer: publicCustomer(customer),
    session: {
      sub: customer.id,
      kind: "CUSTOMER",
      role: "CUSTOMER",
      name: customer.name,
      email: customer.email ?? undefined,
    } satisfies SessionPayload,
  };
}

export async function loginProfile(email: string, password: string) {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.email, email))
    .limit(1);

  if (!profile?.passwordHash) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
  }

  const valid = await verifyPassword(password, profile.passwordHash);
  if (!valid) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "Email atau kata sandi salah.");
  }

  if (!profile.isActive) {
    throw new ApiError(403, "ACCOUNT_INACTIVE", "Akun ini sedang dinonaktifkan.");
  }

  if (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN") {
    throw new ApiError(403, "FORBIDDEN", "Akun ini tidak memiliki akses admin console.");
  }

  await db
    .update(profiles)
    .set({ lastLoginAt: new Date() })
    .where(eq(profiles.id, profile.id));

  return {
    profile: publicProfile(profile),
    session: {
      sub: profile.id,
      kind: "PROFILE",
      role: profile.role,
      name: profile.fullName,
      email: profile.email,
    } satisfies SessionPayload,
  };
}

export async function getMe(session: SessionPayload) {
  if (session.kind === "PROFILE") {
    const [profile] = await db
      .select()
      .from(profiles)
      .where(eq(profiles.id, session.sub))
      .limit(1);

    if (!profile || !profile.isActive) {
      throw ApiError.unauthorized("Sesi tidak valid atau akun sudah nonaktif.");
    }

    return { kind: "PROFILE" as const, profile: publicProfile(profile) };
  }

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, session.sub))
    .limit(1);

  if (!customer) throw ApiError.unauthorized("Sesi tidak valid.");

  return { kind: "CUSTOMER" as const, customer: publicCustomer(customer) };
}

export async function requestPasswordReset(email: string) {
  assertMailConfigured();

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.email, email))
    .limit(1);

  // Always return success to avoid account enumeration.
  if (!customer) return;

  const token = randomToken(32);
  await db.insert(passwordResetTokens).values({
    customerId: customer.id,
    tokenHash: sha256(token),
    expiresAt: addMinutes(new Date(), 15),
  });

  await sendPasswordResetEmail({
    to: customer.email ?? email,
    name: customer.name,
    token,
  });
}

export async function resetCustomerPassword(token: string, newPassword: string) {
  const tokenHash = sha256(token);

  const [row] = await db
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, tokenHash),
        isNull(passwordResetTokens.usedAt),
      ),
    )
    .limit(1);

  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw ApiError.badRequest("Tautan reset password tidak valid atau sudah kedaluwarsa.");
  }

  const passwordHash = await hashPassword(newPassword);

  await db.transaction(async (tx) => {
    await tx
      .update(customers)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(customers.id, row.customerId));

    await tx
      .update(passwordResetTokens)
      .set({ usedAt: new Date() })
      .where(eq(passwordResetTokens.id, row.id));
  });

  return true;
}

export async function changeCustomerPassword(
  customerId: string,
  currentPassword: string,
  newPassword: string,
) {
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!customer?.passwordHash) {
    throw ApiError.badRequest("Akun ini belum memiliki kata sandi.");
  }

  const valid = await verifyPassword(currentPassword, customer.passwordHash);
  if (!valid) {
    throw ApiError.badRequest("Kata sandi saat ini salah.");
  }

  const passwordHash = await hashPassword(newPassword);
  await db
    .update(customers)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(customers.id, customerId));

  return true;
}
