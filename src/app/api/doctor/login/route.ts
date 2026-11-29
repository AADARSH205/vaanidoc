import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  setDemoDoctorCookie,
  verifyDemoCredentials,
} from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { createSupabaseServerAuthClient } from "@/lib/db/supabase-server";
import { getRuntimeMode } from "@/lib/env";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody } from "@/lib/http/route-errors";

const LoginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(256),
});

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "doctor:login", 15, 5 * 60_000);
    const body = LoginSchema.parse(await parseJsonBody(req));
    const mode = getRuntimeMode();
    const repo = getIntakeRepository();

    if (!mode.hasLiveSupabase) {
      if (!verifyDemoCredentials(body.email, body.password)) {
        return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
      }
      const profile = await repo.getDoctorProfile("00000000-0000-4000-8000-00000000d0c1");
      if (!profile) {
        return NextResponse.json({ error: "Demo doctor profile unavailable." }, { status: 500 });
      }
      const res = NextResponse.json({ profile, demoMode: true });
      setDemoDoctorCookie(res, profile.user_id);
      return res;
    }

    const supabase = await createSupabaseServerAuthClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: body.email,
      password: body.password,
    });
    if (error || !data.user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const profile = await repo.getDoctorProfile(data.user.id);
    if (!profile) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Account is not authorized for a VaaniDoc clinic." },
        { status: 403 }
      );
    }

    return NextResponse.json({ profile, demoMode: false });
  } catch (err) {
    return handleRouteError(err);
  }
}
