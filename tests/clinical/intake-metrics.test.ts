import { describe, expect, it } from "vitest";
import {
  MANUAL_HISTORY_BASELINE_MINUTES,
  computeIntakeImpact,
  formatIntakeDuration,
} from "@/lib/clinical/intake-metrics";
import { createEmptyStructuredSummary } from "@/lib/db/repository";
import type { ConsultationRecord } from "@/lib/clinical/types";

function record(overrides: Partial<ConsultationRecord>): ConsultationRecord {
  const summary = createEmptyStructuredSummary();
  summary.main_concern.status = "reported";
  summary.duration.status = "reported";
  summary.allergies.status = "no";
  return {
    id: "11111111-1111-4111-8111-111111111111",
    consultation_code: "VD-MET001",
    clinic_id: "default-clinic",
    patient_language: "mr",
    consent_given: true,
    consent_timestamp: "2026-11-30T10:00:00.000Z",
    status: "submitted",
    original_transcript: "x",
    edited_transcript: "x",
    english_translation: "x",
    uncertain_segments: [],
    emergency_flag_detected: false,
    structured_summary: summary,
    patient_summary: null,
    translated_summaries: {},
    patient_confirmed: true,
    patient_confirmed_at: "2026-11-30T10:02:00.000Z",
    reviewed_at: null,
    reviewed_by: null,
    created_at: "2026-11-30T10:00:00.000Z",
    updated_at: "2026-11-30T10:02:00.000Z",
    ...overrides,
  };
}

describe("computeIntakeImpact", () => {
  it("measures intake time from consent to patient confirmation", () => {
    const impact = computeIntakeImpact([
      record({}),
      record({
        id: "22222222-2222-4222-8222-222222222222",
        patient_confirmed_at: "2026-11-30T10:04:00.000Z",
      }),
    ]);
    expect(impact.measuredCount).toBe(2);
    expect(impact.avgIntakeSeconds).toBe(180);
    expect(impact.fieldsCapturedPct).toBe(38);
    expect(impact.avgFollowups).toBe(2);
    expect(impact.estimatedMinutesSaved).toBe(
      Math.round((MANUAL_HISTORY_BASELINE_MINUTES - 3) * 10) / 10
    );
  });

  it("ignores unconfirmed drafts and impossible durations", () => {
    const impact = computeIntakeImpact([
      record({ patient_confirmed_at: null, patient_confirmed: false }),
      record({ patient_confirmed_at: "2026-11-30T09:00:00.000Z" }),
    ]);
    // Only the confirmed record counts for coverage; its broken timestamp is excluded
    // from timing, so no misleading "time saved" figure is produced.
    expect(impact.measuredCount).toBe(1);
    expect(impact.avgIntakeSeconds).toBeNull();
    expect(impact.fieldsCapturedPct).toBe(38);
    expect(impact.estimatedMinutesSaved).toBeNull();
  });

  it("formats durations for the dashboard", () => {
    expect(formatIntakeDuration(102)).toBe("1m 42s");
    expect(formatIntakeDuration(42)).toBe("42s");
  });
});
