import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { getPatientSessionFromRequest, hashSessionToken } from "@/lib/auth/patient-session";
import { DoctorUnauthorizedError } from "@/lib/auth/doctor-session";
import {
  ConsentRequiredError,
  ConsultationLockedError,
  NotFoundError,
  SessionUnauthorizedError,
} from "@/lib/db/repository";

export function requirePatientTokenHash(req: NextRequest): string {
  const raw = getPatientSessionFromRequest(req);
  if (!raw) throw new SessionUnauthorizedError("Missing patient intake session cookie.");
  return hashSessionToken(raw);
}

export function handleRouteError(err: unknown): NextResponse {
  if (err instanceof ZodError) {
    return NextResponse.json(
      { error: "Invalid request payload", details: err.flatten().fieldErrors },
      { status: 400 }
    );
  }
  if (err instanceof ConsentRequiredError) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
  if (err instanceof SessionUnauthorizedError || err instanceof DoctorUnauthorizedError) {
    return NextResponse.json({ error: err.message }, { status: 401 });
  }
  if (err instanceof NotFoundError) {
    return NextResponse.json({ error: err.message }, { status: 404 });
  }
  if (err instanceof ConsultationLockedError) {
    return NextResponse.json({ error: err.message }, { status: 409 });
  }

  console.error("[VaaniDoc API Error]", err);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}
