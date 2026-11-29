import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";

export const PATIENT_SESSION_COOKIE = "vaanidoc_session";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateRawToken(): string {
  return randomBytes(32).toString("hex");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function createConsultationCode(): string {
  const bytes = randomBytes(6);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CODE_CHARS[bytes[i] % CODE_CHARS.length];
  }
  return `VD-${suffix}`;
}

export async function getPatientSessionCookie(): Promise<string | null> {
  const store = await cookies();
  return store.get(PATIENT_SESSION_COOKIE)?.value ?? null;
}

export function setPatientSessionCookie(res: NextResponse, rawToken: string): void {
  res.cookies.set(PATIENT_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 2, // 2 hours for active draft intake
  });
}

export function clearPatientSessionCookie(res: NextResponse): void {
  res.cookies.set(PATIENT_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
