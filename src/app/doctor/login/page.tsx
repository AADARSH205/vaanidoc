import { getDemoDoctorCredentials, getRuntimeMode, isJudgeLoginEnabled } from "@/lib/env";
import { DoctorLoginForm } from "@/components/doctor/DoctorLoginForm";

export const dynamic = "force-dynamic";

export default function DoctorLoginPage() {
  const mode = getRuntimeMode();
  const isDemoMode = !mode.hasLiveSupabase;
  // Never pass judge credentials to the client; the 1-click button signs in server-side.
  const demo = isDemoMode ? getDemoDoctorCredentials() : null;

  return (
    <DoctorLoginForm
      isDemoMode={isDemoMode}
      judgeLoginEnabled={isJudgeLoginEnabled()}
      demoEmail={demo?.email}
      demoPassword={demo?.password}
    />
  );
}
