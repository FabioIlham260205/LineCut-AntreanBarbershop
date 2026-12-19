import { createHash, randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import type { NextResponse } from "next/server";

import { ApiError } from "./errors";

export const SESSION_COOKIE = "linecut_session";
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export type SessionKind = "PROFILE" | "CUSTOMER";
export type SessionRole = "SUPER_ADMIN" | "ADMIN" | "STAFF" | "CUSTOMER";

export type SessionPayload = {
  sub: string;
  kind: SessionKind;
  role: SessionRole;
  name: string;
  email?: string;
};

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new ApiError(
      500,
      "CONFIG_ERROR",
      "JWT_SECRET belum dikonfigurasi (minimal 32 karakter).",
    );
  }
  return new TextEncoder().encode(secret);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      algorithms: ["HS256"],
    });

    if (
      typeof payload.sub !== "string" ||
      (payload.kind !== "PROFILE" && payload.kind !== "CUSTOMER") ||
      typeof payload.role !== "string" ||
      typeof payload.name !== "string"
    ) {
      return null;
    }

    return {
      sub: payload.sub,
      kind: payload.kind,
      role: payload.role as SessionRole,
      name: payload.name,
      email: typeof payload.email === "string" ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get("cookie");
  if (!header) return null;

  for (const part of header.split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return decodeURIComponent(rest.join("="));
  }

  return null;
}

export async function getSession(request: Request): Promise<SessionPayload | null> {
  const token = readCookie(request, SESSION_COOKIE);
  if (!token) return null;
  return verifySession(token);
}

export async function requireSession(request: Request): Promise<SessionPayload> {
  const session = await getSession(request);
  if (!session) throw ApiError.unauthorized();
  return session;
}

export async function requireRoles(
  request: Request,
  roles: SessionRole[],
): Promise<SessionPayload> {
  const session = await requireSession(request);
  if (!roles.includes(session.role)) throw ApiError.forbidden();
  return session;
}

export function requireCustomer(request: Request): Promise<SessionPayload> {
  return requireRoles(request, ["CUSTOMER"]);
}

export function requireAdmin(request: Request): Promise<SessionPayload> {
  return requireRoles(request, ["ADMIN", "SUPER_ADMIN"]);
}

export function requireSuperAdmin(request: Request): Promise<SessionPayload> {
  return requireRoles(request, ["SUPER_ADMIN"]);
}

export function sessionCookieOptions() {
  const sameSite = (process.env.COOKIE_SAMESITE ?? "lax") as
    | "lax"
    | "strict"
    | "none";

  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" || sameSite === "none",
    sameSite,
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  } as const;
}

export function setSessionCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    ...sessionCookieOptions(),
  });
}

export function clearSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    ...sessionCookieOptions(),
    maxAge: 0,
  });
}

export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}
