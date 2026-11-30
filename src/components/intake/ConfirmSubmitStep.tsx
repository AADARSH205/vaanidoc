"use client";

import { useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, Mic, Volume2 } from "lucide-react";
import type { ConsultationDetail, PatientLanguage } from "@/lib/clinical/types";
import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import type { PatientCopy } from "@/lib/i18n/patient";
import { fetchWithTimeout, RequestTimeoutError } from "@/lib/http/fetch-with-timeout";

interface ConfirmSubmitStepProps {
  detail: ConsultationDetail;
  language: PatientLanguage;
  copy: PatientCopy;
  onBackToEdit: () => void;
  onBackToSpeak: () => void;
  onConfirmed: (consultationCode: string) => void;
}

export function ConfirmSubmitStep({
  detail,
  copy,
  onBackToEdit,
  onBackToSpeak,
  onConfirmed,
}: ConfirmSubmitStepProps) {
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingTts, setLoadingTts] = useState(false);
  const [ttsFailed, setTtsFailed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [idempotencyKey] = useState(() => `confirm-${detail.id}-${crypto.randomUUID()}`);

  const localized = detail.patient_summary;

  async function handlePlaySummary() {
    setLoadingTts(true);
    setTtsFailed(false);
    try {
      const res = await fetchWithTimeout("/api/intake/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 25_000,
        body: JSON.stringify({ consultationId: detail.id }),
      });
      if (!res.ok) throw new Error("tts_failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      await audio.play();
    } catch {
      setTtsFailed(true);
    } finally {
      setLoadingTts(false);
    }
  }

  async function handleConfirmSubmit() {
    if (!checked) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetchWithTimeout(`/api/consultations/${detail.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 15_000,
        body: JSON.stringify({ idempotencyKey }),
      });
      if (!res.ok) throw new Error("confirm_failed");
      const receipt = (await res.json()) as { consultationCode?: string };
      if (!receipt.consultationCode) {
        throw new Error("missing_receipt");
      }
      onConfirmed(receipt.consultationCode);
    } catch (err) {
      setError(err instanceof RequestTimeoutError ? copy.networkTimeoutError : copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-6 animate-enter">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{copy.confirmTitle}</h1>
          <p className="text-base text-[var(--text-secondary)]">{copy.confirmSubtitle}</p>
        </div>

        <button
          type="button"
          disabled={loadingTts}
          onClick={handlePlaySummary}
          className="min-h-[44px] rounded-[10px] border border-[var(--brand-tint-border)] bg-[var(--brand-tint)] px-4 py-2 text-sm font-medium text-[var(--brand-accent-ink)] hover:opacity-90 flex items-center gap-2 cursor-pointer disabled:opacity-50 transition-opacity"
        >
          {loadingTts ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Volume2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
          {loadingTts ? copy.listeningLoading : copy.listenSummaryButton}
        </button>
      </div>

      {ttsFailed && (
        <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm text-[var(--text-secondary)]">
          {copy.ttsUnavailableNote}
        </p>
      )}

      <div className="rounded-xl border border-[var(--brand-tint-border)] bg-[var(--brand-tint)]/50 p-5 space-y-4">
        <p className="text-base sm:text-lg font-medium text-[var(--text-primary)] leading-relaxed">
          {localized?.narrative || detail.edited_transcript}
        </p>

        {localized && (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--brand-tint-border)]">
            {APPROVED_QUESTION_IDS.map((id) => {
              const field = localized.fields[id];
              return (
                <div key={id} className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3">
                  <dt className="text-xs font-medium text-[var(--text-muted)]">{field.label}</dt>
                  <dd className="text-sm sm:text-base font-medium text-[var(--text-primary)] mt-0.5">
                    {field.value ?? copy.notReportedShort}
                  </dd>
                </div>
              );
            })}
          </dl>
        )}
      </div>

      {detail.uncertain_segments.length > 0 && (
        <div className="rounded-xl border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] p-4 text-[var(--status-uncertain-ink)] space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            <span>{copy.uncertaintyWarningTitle}</span>
          </div>
          <ul className="list-disc pl-5 text-sm space-y-1">
            {detail.uncertain_segments.map((u, idx) => (
              <li key={`${u.source}-${idx}`}>
                <span className="font-medium">&ldquo;{u.text}&rdquo;</span>: {u.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 text-xs sm:text-sm text-[var(--text-secondary)]">
        {copy.confirmFinalNotice}
      </p>

      {error && (
        <div role="alert" className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]">
          {error}
        </div>
      )}

      <label className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 cursor-pointer">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          className="mt-1 h-5 w-5 accent-[var(--brand-primary)]"
        />
        <span className="text-base font-medium text-[var(--text-primary)]">
          {copy.confirmCheckbox}
        </span>
      </label>

      <div className="flex flex-col-reverse sm:flex-row gap-3">
        <button
          type="button"
          onClick={onBackToSpeak}
          className="min-h-[48px] sm:w-auto rounded-[10px] border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] px-5 py-2.5 text-sm font-medium text-[var(--status-uncertain-ink)] hover:opacity-90 flex items-center justify-center gap-2 cursor-pointer transition-opacity"
        >
          <Mic className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {copy.voiceReRecordButton} / {copy.backToEditButton}
        </button>

        <button
          type="button"
          onClick={onBackToEdit}
          className="min-h-[48px] sm:w-auto rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {copy.backToEditButton}
        </button>

        <button
          type="button"
          disabled={!checked || submitting}
          onClick={handleConfirmSubmit}
          className="flex-1 min-h-[48px] rounded-[10px] bg-[var(--brand-primary)] px-6 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-40 cursor-pointer transition-colors"
        >
          {submitting ? copy.micProcessing : copy.confirmSubmitButton}
        </button>
      </div>
    </section>
  );
}
