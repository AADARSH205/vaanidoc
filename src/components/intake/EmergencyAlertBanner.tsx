import { AlertTriangle, Phone } from "lucide-react";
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
      className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] p-4 sm:p-5 text-[var(--status-emergency-ink)] space-y-3"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
        <div className="space-y-1">
          <p className="text-base font-semibold">{copy.emergencyTitle}</p>
          <p className="text-sm leading-relaxed">{copy.emergencyBody}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2.5 pt-1">
        <a
          href="tel:108"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[10px] bg-[var(--status-emergency-ink)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-emergency-ink)] focus-visible:ring-offset-2 transition-opacity"
        >
          <Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {copy.call108}
        </a>
        <a
          href="tel:112"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[10px] border border-[var(--status-emergency-border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--status-emergency-ink)] hover:bg-[var(--status-emergency-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-emergency-ink)] focus-visible:ring-offset-2 transition-colors"
        >
          <Phone className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {copy.call112}
        </a>
        <button
          type="button"
          onClick={onStopAndSeekHelp}
          className="min-h-[44px] rounded-[10px] bg-[var(--status-emergency-ink)] px-4 py-2 text-sm font-medium text-white hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-emergency-ink)] focus-visible:ring-offset-2 cursor-pointer transition-opacity"
        >
          {copy.emergencyStopHelp}
        </button>
        <button
          type="button"
          onClick={onExpressFinish}
          className="min-h-[44px] rounded-[10px] border border-[var(--status-emergency-border)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--status-emergency-ink)] hover:bg-[var(--status-emergency-bg)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-emergency-ink)] focus-visible:ring-offset-2 cursor-pointer transition-colors"
        >
          {copy.emergencyExpressFinish}
        </button>
      </div>
    </div>
  );
}
