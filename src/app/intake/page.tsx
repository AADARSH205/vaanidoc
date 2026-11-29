import { getRuntimeMode } from "@/lib/env";
import { PatientIntakeFlow } from "@/components/intake/PatientIntakeFlow";

interface IntakePageProps {
  searchParams: Promise<{ submitted?: string }>;
}

const VALID_CONSULTATION_CODE = /^VD-[A-Z0-9]{4,12}$/;

export default async function IntakePage({ searchParams }: IntakePageProps) {
  const params = await searchParams;
  const mode = getRuntimeMode();
  const submittedCode =
    params.submitted && VALID_CONSULTATION_CODE.test(params.submitted)
      ? params.submitted
      : null;

  return (
    <PatientIntakeFlow
      initialSubmittedCode={submittedCode}
      initialDemoMode={mode.isDemoMode}
    />
  );
}
