import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { getDemoDoctorCredentials, getRuntimeMode } from "@/lib/env";
import { getIntakeRepository } from "@/lib/db/repository";
import { createSupabaseServerAuthClient } from "@/lib/db/supabase-server";
import type { DoctorProfileRecord } from "@/lib/clinical/types";

export const DEMO_DOCTOR_COOKIE = "vaanidoc_demo_doctor";
export const DEMO_DOCTOR_ID = "00000000-0000-4000-8000-00000000d0c1";

const globalAuth = globalThis as unknown as {
  __vaanidocEphemeralDemoSecret?: string;
};

export class DoctorUnauthorizedError extends Error {
  constructor(message = "Doctor authentication required.") {
    super(message);
  }
}

function getDemoSigningSecret(): string {
  const configured =
    process.env.DEMO_SESSION_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (configured) return configured;

  if (!globalAuth.__vaanidocEphemeralDemoSecret) {
    globalAuth.__vaanidocEphemeralDemoSecret = randomBytes(32).toString("hex");
  }
  return globalAuth.__vaanidocEphemeralDemoSecret;
}

export function createDemoDoctorCookieValue(userId = DEMO_DOCTOR_ID): string {
  const sig = createHmac("sha256", getDemoSigningSecret()).update(userId).digest("hex");
  return `${userId}.${sig}`;
}

export function verifyDemoDoctorCookieValue(raw: string | null | undefined): string | null {
  if (!raw || !raw.includes(".")) return null;
  const [userId, sig] = raw.split(".");
  if (!userId || !sig) return null;
  const expected = createHmac("sha256", getDemoSigningSecret()).update(userId).digest("hex");
  try {
    const a = Buffer.from(sig, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    return userId;
  } catch {
    return null;
  }
}

export function setDemoDoctorCookie(res: NextResponse, userId = DEMO_DOCTOR_ID): void {
  res.cookies.set(DEMO_DOCTOR_COOKIE, createDemoDoctorCookieValue(userId), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 8,
  });
}

export function clearDemoDoctorCookie(res: NextResponse): void {
  res.cookies.set(DEMO_DOCTOR_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

async function readDemoCookie(req?: NextRequest): Promise<string | null> {
  if (req) {
    const fromCookies = req.cookies.get(DEMO_DOCTOR_COOKIE)?.value;
    if (fromCookies) return fromCookies;
    const header = req.headers.get("cookie") ?? "";
    for (const part of header.split(";")) {
      const [k, ...rest] = part.trim().split("=");
      if (k === DEMO_DOCTOR_COOKIE) return decodeURIComponent(rest.join("="));
    }
    return null;
  }
  const store = await cookies();
  return store.get(DEMO_DOCTOR_COOKIE)?.value ?? null;
}

export async function requireAuthenticatedDoctor(
  req?: NextRequest
): Promise<DoctorProfileRecord> {
  const repo = getIntakeRepository();
  const mode = getRuntimeMode();

  if (!mode.hasLiveSupabase) {
    const raw = await readDemoCookie(req);
    const userId = verifyDemoDoctorCookieValue(raw);
    if (!userId) throw new DoctorUnauthorizedError();
    const profile = await repo.getDoctorProfile(userId);
    if (!profile) throw new DoctorUnauthorizedError();
    return profile;
  }

  const supabase = await createSupabaseServerAuthClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new DoctorUnauthorizedError();

  const profile = await repo.getDoctorProfile(user.id);
  if (!profile) {
    throw new DoctorUnauthorizedError("Account is not registered as an authorized clinic doctor.");
  }
  return profile;
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

export function verifyDemoCredentials(email: string, password: string): boolean {
  const expected = getDemoDoctorCredentials();
  const emailMatch = timingSafeEqual(
    sha256(email.trim().toLowerCase()),
    sha256(expected.email.toLowerCase())
  );
  const passwordMatch = timingSafeEqual(sha256(password), sha256(expected.password));
  return emailMatch && passwordMatch;
}
