import { NextResponse, type NextRequest } from "next/server";
import { DEMO_DOCTOR_ID, setDemoDoctorCookie } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { createSupabaseServerAuthClient } from "@/lib/db/supabase-server";
import {
  getJudgeDoctorCredentials,
  getRuntimeMode,
  isJudgeLoginRequested,
} from "@/lib/env";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError } from "@/lib/http/route-errors";

/**
 * One-click judge sign-in. Credentials stay on the server: the browser only receives
 * the resulting session cookie, never the judge email or password.
 */
export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "doctor:judge-login", 10, 5 * 60_000);

    if (!isSameOrigin(req)) {
      return NextResponse.json({ error: "Cross-origin request rejected." }, { status: 403 });
    }
    const mode = getRuntimeMode();
    if (!isJudgeLoginRequested()) {
      return NextResponse.json({ error: "Judge access is not enabled." }, { status: 403 });
    }

    const credentials = getJudgeDoctorCredentials();
    if (!credentials) {
      return NextResponse.json(
        { error: "Judge access is not fully configured." },
        { status: 503 }
      );
    }

    const repo = getIntakeRepository();

    if (!mode.hasLiveSupabase) {
      const profile = await repo.getDoctorProfile(DEMO_DOCTOR_ID);
      if (!profile) {
        return NextResponse.json(
          { error: "Demo doctor profile unavailable." },
          { status: 500 }
        );
      }
      const res = NextResponse.json({ profile, demoMode: true });
      setDemoDoctorCookie(res, profile.user_id);
      return res;
    }

    const supabase = await createSupabaseServerAuthClient();
    const { data, error } = await supabase.auth.signInWithPassword(credentials);
    if (error || !data.user) {
      console.error("[Judge Login] Supabase sign-in failed", error?.status ?? "no_user");
      return NextResponse.json(
        { error: "Judge sign-in failed. Check judge credentials." },
        { status: 503 }
      );
    }

    const profile = await repo.getDoctorProfile(data.user.id);
    if (!profile) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Judge account is not registered as an authorized clinic doctor." },
        { status: 403 }
      );
    }

    return NextResponse.json({ profile, demoMode: false });
  } catch (err) {
    return handleRouteError(err);
  }
}

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  // Non-browser clients (cURL, uptime checks) omit Origin; the endpoint still requires
  // enabled judge access plus valid server-side credentials.
  if (!origin) return true;
  try {
    return new URL(origin).host === req.headers.get("host");
  } catch {
    return false;
  }
}
