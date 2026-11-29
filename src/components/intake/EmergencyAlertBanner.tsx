import { AlertTriangle } from "lucide-react";
import type { PatientCopy } from "@/lib/i18n/patient";

interface EmergencyAlertBannerProps {
  copy: PatientCopy;
  onExpressFinish: () => void;
  onStopAndSeekHelp: () => void;
}

export function EmergencyAlertBanner({
  copy,
  onExpressFinish,
  onStopAndSeekHelp,
}: EmergencyAlertBannerProps) {
  return (
    <div
      role="alert"
      className="rounded-2xl border-2 border-red-400 bg-[var(--status-emergency-bg)] p-4 sm:p-5 text-[var(--status-emergency-ink)] shadow-sm space-y-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-6 w-6 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-base sm:text-lg font-bold">{copy.emergencyTitle}</p>
          <p className="text-sm sm:text-base text-red-900 leading-relaxed">{copy.emergencyBody}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5 pt-1">
        <button
          type="button"
          onClick={onStopAndSeekHelp}
          className="min-h-[48px] rounded-xl bg-red-700 px-4 py-2.5 text-sm sm:text-base font-semibold text-white hover:bg-red-800 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 cursor-pointer"
        >
          {copy.emergencyStopHelp}
        </button>
        <button
          type="button"
          onClick={onExpressFinish}
          className="min-h-[48px] rounded-xl border border-red-400 bg-white px-4 py-2.5 text-sm sm:text-base font-semibold text-red-900 hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-red-600 focus:ring-offset-2 cursor-pointer"
        >
          {copy.emergencyExpressFinish}
        </button>
      </div>
    </div>
  );
}
