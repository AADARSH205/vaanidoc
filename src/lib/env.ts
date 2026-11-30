export interface RuntimeMode {
  hasLiveGemini: boolean;
  hasLiveSupabase: boolean;
  isDemoMode: boolean;
}

export function getRuntimeMode(): RuntimeMode {
  const hasLiveGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasLiveSupabase = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );

  return {
    hasLiveGemini,
    hasLiveSupabase,
    isDemoMode: !(hasLiveGemini && hasLiveSupabase),
  };
}

export function getDemoDoctorCredentials(): { email: string; password: string } {
  return {
    email: process.env.DEMO_DOCTOR_EMAIL?.trim() || "doctor@vaanidoc.local",
    password: process.env.DEMO_DOCTOR_PASSWORD?.trim() || "vaanidoc-demo-pass",
  };
}

/**
 * Whether the deployed environment allows judge access at all. Demo Mode always does
 * (synthetic clinic); Live Mode requires the explicit flag.
 */
export function isJudgeLoginRequested(): boolean {
  return (
    !getRuntimeMode().hasLiveSupabase ||
    process.env.ENABLE_JUDGE_LOGIN?.trim().toLowerCase() === "true"
  );
}

/**
 * Whether judge access is both allowed and provisioned. Use this to render entry points,
 * so a half-configured Live Mode never shows a button that resolves to a 503.
 */
export function isJudgeLoginEnabled(): boolean {
  return isJudgeLoginRequested() && getJudgeDoctorCredentials() !== null;
}

/** Server-only judge credentials. Never pass these to a client component. */
export function getJudgeDoctorCredentials(): { email: string; password: string } | null {
  const mode = getRuntimeMode();
  if (!mode.hasLiveSupabase) return getDemoDoctorCredentials();

  const email = process.env.JUDGE_DOCTOR_EMAIL?.trim();
  const password = process.env.JUDGE_DOCTOR_PASSWORD?.trim();
  if (!email || !password) return null;
  return { email, password };
}
