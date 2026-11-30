import { APPROVED_QUESTION_IDS } from "./question-bank";
import type { ConsultationRecord } from "./types";

/**
 * Manual OPD history-taking baseline used only to express measured intake time
 * as an estimated saving. It is an assumption, surfaced as such in the UI.
 */
export const MANUAL_HISTORY_BASELINE_MINUTES = 4;

export interface IntakeImpact {
  measuredCount: number;
  avgIntakeSeconds: number | null;
  fieldsCapturedPct: number | null;
  avgFollowups: number | null;
  estimatedMinutesSaved: number | null;
}

const MAX_PLAUSIBLE_INTAKE_SECONDS = 3600;

export function computeIntakeImpact(items: ConsultationRecord[]): IntakeImpact {
  const durations: number[] = [];
  let capturedTotal = 0;
  let followupTotal = 0;
  let counted = 0;

  for (const item of items) {
    const confirmed = item.patient_confirmed_at ? Date.parse(item.patient_confirmed_at) : NaN;
    const consented = item.consent_timestamp ? Date.parse(item.consent_timestamp) : NaN;
    if (Number.isFinite(confirmed) && Number.isFinite(consented) && confirmed > consented) {
      const seconds = (confirmed - consented) / 1000;
      if (seconds > 0 && seconds <= MAX_PLAUSIBLE_INTAKE_SECONDS) durations.push(seconds);
    }

    if (item.patient_confirmed_at) {
      counted += 1;
      const captured = APPROVED_QUESTION_IDS.filter((id) => {
        const status = item.structured_summary?.[id]?.status;
        return status === "reported" || status === "no";
      }).length;
      capturedTotal += (captured / APPROVED_QUESTION_IDS.length) * 100;

      // Topics the patient addressed beyond the opening complaint: the follow-up
      // questions they actually answered (reported, denied, or marked unknown).
      const addressed = APPROVED_QUESTION_IDS.filter(
        (id) => id !== "main_concern" && item.structured_summary?.[id]?.status !== "not_reported"
      ).length;
      followupTotal += addressed;
    }
  }

  const avgIntakeSeconds = durations.length
    ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length)
    : null;

  return {
    measuredCount: counted,
    avgIntakeSeconds,
    fieldsCapturedPct: counted ? Math.round(capturedTotal / counted) : null,
    avgFollowups: counted ? Math.round((followupTotal / counted) * 10) / 10 : null,
    estimatedMinutesSaved:
      avgIntakeSeconds === null
        ? null
        : Math.max(0, Math.round((MANUAL_HISTORY_BASELINE_MINUTES - avgIntakeSeconds / 60) * 10) / 10),
  };
}

export function formatIntakeDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return minutes > 0 ? `${minutes}m ${String(seconds).padStart(2, "0")}s` : `${seconds}s`;
}
