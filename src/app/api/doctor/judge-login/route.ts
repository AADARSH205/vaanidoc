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
      const code = error?.code ?? "unknown";
      console.error(
        "[Judge Login] Supabase sign-in failed",
        JSON.stringify({ code, status: error?.status ?? null, message: error?.message ?? null })
      );
      return NextResponse.json(
        { error: judgeSignInHint(code), code },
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

/**
 * Supabase collapses several very different provisioning failures behind 503, and the
 * operator sees this message during a live demo. Name the actual cause and the fix.
 * The judge email itself is never echoed, so this reveals provisioning state only.
 */
function judgeSignInHint(code: string): string {
  switch (code) {
    case "invalid_credentials":
      return "Judge sign-in failed: Supabase rejected these credentials. The judge account does not exist in this Supabase project, or JUDGE_DOCTOR_PASSWORD differs from the seeded password. Run `npm run seed:judge` against this project.";
    case "email_not_confirmed":
      return "Judge sign-in failed: the judge account exists but its email is unconfirmed. Re-run `npm run seed:judge` (it confirms the account), or confirm the user in the Supabase dashboard.";
    case "user_banned":
      return "Judge sign-in failed: the judge account is banned in Supabase.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Judge sign-in failed: Supabase is rate limiting auth requests. Retry in a minute.";
    default:
      return "Judge sign-in failed: Supabase auth is unreachable or misconfigured. Check JUDGE_DOCTOR_EMAIL, JUDGE_DOCTOR_PASSWORD, and the Supabase project keys, then redeploy.";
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
