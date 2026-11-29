import { getRuntimeMode } from "@/lib/env";
import { PatientIntakeFlow } from "@/components/intake/PatientIntakeFlow";

interface IntakePageProps {
  searchParams: Promise<{ submitted?: string }>;
}

export default async function IntakePage({ searchParams }: IntakePageProps) {
  const params = await searchParams;
  const mode = getRuntimeMode();

  return (
    <PatientIntakeFlow
      initialSubmittedCode={params.submitted ?? null}
      initialDemoMode={mode.isDemoMode}
    />
  );
}
