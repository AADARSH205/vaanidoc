import { NextResponse } from "next/server";
import { clearDemoDoctorCookie } from "@/lib/auth/doctor-session";
import { createSupabaseServerAuthClient } from "@/lib/db/supabase-server";
import { getRuntimeMode } from "@/lib/env";

export async function POST() {
  if (getRuntimeMode().hasLiveSupabase) {
    const supabase = await createSupabaseServerAuthClient();
    await supabase.auth.signOut();
  }
  const res = NextResponse.json({ loggedOut: true });
  clearDemoDoctorCookie(res);
  return res;
}
