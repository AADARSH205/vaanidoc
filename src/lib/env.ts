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
