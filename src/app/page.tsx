import { getRuntimeMode, isJudgeLoginEnabled } from "@/lib/env";
import { LandingPageClient } from "@/components/landing/LandingPageClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { isDemoMode } = getRuntimeMode();
  return (
    <LandingPageClient
      isDemoMode={isDemoMode}
      judgeLoginEnabled={isJudgeLoginEnabled()}
    />
  );
}
