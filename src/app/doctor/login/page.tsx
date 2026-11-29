import { getDemoDoctorCredentials, getRuntimeMode } from "@/lib/env";
import { DoctorLoginForm } from "@/components/doctor/DoctorLoginForm";

export const dynamic = "force-dynamic";

export default function DoctorLoginPage() {
  const mode = getRuntimeMode();
  const isDemoMode = !mode.hasLiveSupabase;
  const demo = isDemoMode ? getDemoDoctorCredentials() : null;

  return (
    <DoctorLoginForm
      isDemoMode={isDemoMode}
      demoEmail={demo?.email}
      demoPassword={demo?.password}
    />
  );
}
