"use client";

import { useState } from "react";
import { Check, Mic, Pencil, Save } from "lucide-react";
import type { ConsultationDetail, PatientLanguage } from "@/lib/clinical/types";
import type { PatientCopy } from "@/lib/i18n/patient";
import { fetchWithTimeout, RequestTimeoutError } from "@/lib/http/fetch-with-timeout";
import { VoiceRecorderButton } from "@/components/intake/VoiceRecorderButton";

interface ReviewEditStepProps {
  detail: ConsultationDetail;
  language: PatientLanguage;
  copy: PatientCopy;
  onUpdated: (detail: ConsultationDetail) => void;
  onProceedToConfirm: () => void;
}

export function ReviewEditStep({
  detail,
  language,
  copy,
  onUpdated,
  onProceedToConfirm,
}: ReviewEditStepProps) {
  const [transcriptDraft, setTranscriptDraft] = useState(detail.edited_transcript);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const a of detail.answers) map[a.question_id] = a.edited_answer;
    return map;
  });
  const [voiceTarget, setVoiceTarget] = useState<string | null>(null);
  const [savingTarget, setSavingTarget] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function saveCorrection(
    targetType: "transcript" | "answer",
    targetKey: string,
    newText: string,
    editSource: "text" | "voice"
  ) {
    if (!newText.trim()) return;
    setSavingTarget(targetKey);
    setError(null);
    setSavedFeedback(null);

    try {
      const res = await fetchWithTimeout("/api/intake/edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 25_000,
        body: JSON.stringify({
          consultationId: detail.id,
          targetType,
          targetKey,
          newText: newText.trim(),
          editSource,
        }),
      });
      if (!res.ok) throw new Error("edit_failed");
      const data = (await res.json()) as { detail: ConsultationDetail };
      onUpdated(data.detail);
      setTranscriptDraft(data.detail.edited_transcript);
      const refreshed: Record<string, string> = {};
      for (const a of data.detail.answers) refreshed[a.question_id] = a.edited_answer;
      setAnswerDrafts(refreshed);
      setVoiceTarget(null);
      setSavedFeedback(copy.editSavedNote);
    } catch (err) {
      setError(err instanceof RequestTimeoutError ? copy.networkTimeoutError : copy.genericError);
      throw err;
    } finally {
      setSavingTarget(null);
    }
  }

  const transcriptDirty = transcriptDraft.trim() !== detail.edited_transcript.trim();

  return (
    <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-6 animate-enter">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{copy.reviewTitle}</h1>
        <p className="text-base text-[var(--text-secondary)]">{copy.reviewSubtitle}</p>
        {detail.original_transcript && (
          <p className="text-xs text-[var(--text-muted)]">{copy.originalPreservedBadge}</p>
        )}
      </div>

      {savedFeedback && (
        <div
          role="status"
          className="rounded-xl border border-[var(--pine-border)] bg-[var(--pine-tint)] px-4 py-3 text-sm font-medium text-[var(--pine-ink)] flex items-center gap-2"
        >
          <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
          <span>{savedFeedback}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="edit-main-transcript" className="text-sm font-medium text-[var(--text-primary)] flex items-center gap-1.5">
            <Pencil className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
            {copy.originalStoryLabel}
          </label>
          <button
            type="button"
            onClick={() => setVoiceTarget(voiceTarget === "main_transcript" ? null : "main_transcript")}
            className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Mic className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
            {copy.voiceReRecordButton}
          </button>
        </div>

        <textarea
          id="edit-main-transcript"
          rows={3}
          value={transcriptDraft}
          onChange={(e) => setTranscriptDraft(e.target.value)}
          className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-3 text-base sm:text-lg text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
        />

        {voiceTarget === "main_transcript" && (
          <VoiceRecorderButton
            language={language}
            copy={copy}
            onTranscriptReady={(spoken) =>
              saveCorrection("transcript", "main_transcript", spoken, "voice")
            }
          />
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={
              savingTarget === "main_transcript" ||
              !transcriptDirty ||
              !transcriptDraft.trim()
            }
            onClick={() => void saveCorrection("transcript", "main_transcript", transcriptDraft, "text")}
            className="min-h-[44px] rounded-[10px] bg-[var(--text-primary)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-35 flex items-center gap-2 cursor-pointer transition-opacity"
          >
            <Save className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            {copy.saveEditButton}
          </button>
        </div>
      </div>

      {detail.answers.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{copy.answersSectionLabel}</h2>
          {detail.answers.map((ans) => {
            const draftVal = answerDrafts[ans.question_id] ?? ans.edited_answer;
            const changed = draftVal.trim() !== ans.edited_answer.trim();
            return (
              <div
                key={ans.question_id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                    {ans.question_text_patient_lang}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setVoiceTarget(voiceTarget === ans.question_id ? null : ans.question_id)
                    }
                    className="min-h-[36px] shrink-0 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Mic className="h-3.5 w-3.5 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
                    {copy.voiceReRecordButton}
                  </button>
                </div>

                <input
                  type="text"
                  value={draftVal}
                  onChange={(e) =>
                    setAnswerDrafts((prev) => ({ ...prev, [ans.question_id]: e.target.value }))
                  }
                  className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
                />

                {voiceTarget === ans.question_id && (
                  <VoiceRecorderButton
                    language={language}
                    copy={copy}
                    onTranscriptReady={(spoken) =>
                      saveCorrection("answer", ans.question_id, spoken, "voice")
                    }
                  />
                )}

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingTarget === ans.question_id || !changed || !draftVal.trim()}
                    onClick={() =>
                      void saveCorrection("answer", ans.question_id, draftVal, "text")
                    }
                    className="min-h-[40px] rounded-[10px] bg-[var(--text-primary)] px-4 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-35 flex items-center gap-1.5 cursor-pointer transition-opacity"
                  >
                    <Save className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                    {copy.saveEditButton}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <button
        type="button"
        onClick={onProceedToConfirm}
        className="w-full min-h-[48px] rounded-[10px] bg-[var(--brand-primary)] px-6 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer transition-colors"
      >
        {copy.proceedConfirmButton}
      </button>
    </section>
  );
}
