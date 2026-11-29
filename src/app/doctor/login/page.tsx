import { getDemoDoctorCredentials, getRuntimeMode } from "@/lib/env";
import { DoctorLoginForm } from "@/components/doctor/DoctorLoginForm";

export const dynamic = "force-dynamic";

export default function DoctorLoginPage() {
  const mode = getRuntimeMode();
  const demo = getDemoDoctorCredentials();

  return (
    <DoctorLoginForm
      isDemoMode={!mode.hasLiveSupabase}
      demoEmail={demo.email}
      demoPassword={demo.password}
    />
  );
}
