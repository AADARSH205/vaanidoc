import { NextResponse } from "next/server";
import { clearPatientSessionCookie } from "@/lib/auth/patient-session";

export async function POST() {
  const res = NextResponse.json({ reset: true });
  clearPatientSessionCookie(res);
  return res;
}
