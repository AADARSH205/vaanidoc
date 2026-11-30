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

/**
 * Vercel stores a variable exactly as typed, while .env files and `node --env-file`
 * strip surrounding quotes. Normalizing both sides keeps the seeded judge password
 * and the deployed judge password comparable.
 */
export function normalizeEnvValue(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed) return undefined;
  const unquoted = trimmed.replace(/^(['"])([\s\S]*)\1$/, "$2").trim();
  return unquoted || undefined;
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
    normalizeEnvValue(process.env.ENABLE_JUDGE_LOGIN)?.toLowerCase() === "true"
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

  const email = normalizeEnvValue(process.env.JUDGE_DOCTOR_EMAIL);
  const password = normalizeEnvValue(process.env.JUDGE_DOCTOR_PASSWORD);
  if (!email || !password) return null;
  return { email, password };
}
