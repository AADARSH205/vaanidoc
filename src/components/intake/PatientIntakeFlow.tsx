"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import type { ConsultationDetail, PatientLanguage } from "@/lib/clinical/types";
import type { FormattedNextQuestion } from "@/lib/ai/intake-coordinator";
import { getPatientCopy } from "@/lib/i18n/patient";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";
import { VoiceRecorderButton } from "@/components/intake/VoiceRecorderButton";
import { EmergencyAlertBanner } from "@/components/intake/EmergencyAlertBanner";
import { ReviewEditStep } from "@/components/intake/ReviewEditStep";
import { ConfirmSubmitStep } from "@/components/intake/ConfirmSubmitStep";

type FlowStep = "language" | "consent" | "voice" | "followup" | "review" | "confirm" | "submitted";

interface PatientIntakeFlowProps {
  initialSubmittedCode?: string | null;
  initialDemoMode: boolean;
}

export function PatientIntakeFlow({
  initialSubmittedCode = null,
  initialDemoMode,
}: PatientIntakeFlowProps) {
  const [step, setStep] = useState<FlowStep>(initialSubmittedCode ? "submitted" : "language");
  const [language, setLanguage] = useState<PatientLanguage>("mr");
  const [consentChecked, setConsentChecked] = useState(false);
  const [detail, setDetail] = useState<ConsultationDetail | null>(null);
  const [nextQuestion, setNextQuestion] = useState<FormattedNextQuestion | null>(null);
  const [submittedCode, setSubmittedCode] = useState<string | null>(initialSubmittedCode);
  const [isDemoMode, setIsDemoMode] = useState(initialDemoMode);
  const [loading, setLoading] = useState(!initialSubmittedCode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = getPatientCopy(language);

  useEffect(() => {
    if (initialSubmittedCode) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/consultations/current");
        if (!res.ok) return;
        const data = (await res.json()) as {
          activeDraft: ConsultationDetail | null;
          nextQuestion?: FormattedNextQuestion | null;
          isDemoMode: boolean;
        };
        if (!active) return;
        setIsDemoMode(data.isDemoMode);
        if (data.activeDraft) {
          setDetail(data.activeDraft);
          setLanguage(data.activeDraft.patient_language);
          setNextQuestion(data.nextQuestion ?? null);
          if (!data.activeDraft.edited_transcript) {
            setStep("voice");
          } else if (data.nextQuestion) {
            setStep("followup");
          } else {
            setStep("review");
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialSubmittedCode]);

  async function handleConsentSubmit() {
    if (!consentChecked) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/consultations/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientLanguage: language, consentGiven: true }),
      });
      if (!res.ok) throw new Error("consent_failed");
      const created = (await res.json()) as {
        consultationId: string;
        consultationCode: string;
        consentTimestamp: string;
      };
      setDetail({
        id: created.consultationId,
        consultation_code: created.consultationCode,
        clinic_id: "default-clinic",
        session_token_hash: "",
        patient_language: language,
        consent_given: true,
        consent_timestamp: created.consentTimestamp,
        status: "draft",
        original_transcript: "",
        edited_transcript: "",
        english_translation: "",
        uncertain_segments: [],
        emergency_flag_detected: false,
        structured_summary: {} as ConsultationDetail["structured_summary"],
        patient_summary: null,
        translated_summaries: {},
        idempotency_key: null,
        patient_confirmed: false,
        patient_confirmed_at: null,
        reviewed_at: null,
        reviewed_by: null,
        created_at: created.consentTimestamp,
        updated_at: created.consentTimestamp,
        answers: [],
        corrections: [],
        doctor_notes: [],
      });
      setStep("voice");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleInitialTranscript(transcript: string) {
    if (!detail) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/intake/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ consultationId: detail.id, transcript }),
      });
      if (!res.ok) throw new Error("analyze_failed");
      const data = (await res.json()) as {
        detail: ConsultationDetail;
        nextQuestion: FormattedNextQuestion | null;
      };
      setDetail(data.detail);
      setNextQuestion(data.nextQuestion);
      setStep(data.nextQuestion ? "followup" : "review");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFollowupAnswer(
    answerText: string,
    answerStatus?: "reported" | "no" | "unknown"
  ) {
    if (!detail || !nextQuestion) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/intake/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultationId: detail.id,
          answer: {
            questionId: nextQuestion.id,
            answerText,
            answerStatus,
          },
        }),
      });
      if (!res.ok) throw new Error("followup_failed");
      const data = (await res.json()) as {
        detail: ConsultationDetail;
        nextQuestion: FormattedNextQuestion | null;
      };
      setDetail(data.detail);
      setNextQuestion(data.nextQuestion);
      if (!data.nextQuestion) setStep("review");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResetSession() {
    try {
      await fetch("/api/consultations/reset", { method: "POST" });
    } catch {
      // Kiosk reset must clear local patient state even if network fails
    } finally {
      setDetail(null);
      setNextQuestion(null);
      setConsentChecked(false);
      setSubmittedCode(null);
      setError(null);
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", "/intake");
      }
      setStep("language");
    }
  }

  function handleConfirmedReceipt(code: string) {
    setSubmittedCode(code);
    setDetail(null);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", `/intake?submitted=${code}`);
    }
    setStep("submitted");
  }

  const stepIndex: Record<FlowStep, number> = {
    language: 0,
    consent: 1,
    voice: 2,
    followup: 3,
    review: 4,
    confirm: 5,
    submitted: 5,
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-[var(--bg-canvas)]">
        <Loader2 className="h-7 w-7 animate-spin text-[var(--brand-primary)]" strokeWidth={1.5} />
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      {isDemoMode && <DemoModeBanner text={copy.demoModeBanner} />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 sm:px-6 h-16 gap-3">
          <Link href="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]">
            <BrandMark size="sm" />
          </Link>
          <button
            type="button"
            onClick={handleResetSession}
            className="min-h-[38px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
            {copy.newPatientReset}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <nav aria-label="Intake progress" className="grid grid-cols-6 gap-2">
          {copy.stepLabels.map((label, idx) => {
            const current = stepIndex[step];
            const active = idx === current;
            const completed = idx < current || step === "submitted";
            return (
              <div key={label} className="space-y-1.5 text-center">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    completed
                      ? "bg-[var(--pine-primary)]"
                      : active
                        ? "bg-[var(--brand-primary)]"
                        : "bg-[var(--bg-raised)]"
                  }`}
                />
                <span
                  className={`block text-xs ${
                    active
                      ? "text-[var(--brand-primary)] font-semibold"
                      : completed
                        ? "text-[var(--text-secondary)] font-medium"
                        : "text-[var(--text-muted)]"
                  }`}
                >
                  {label}
                </span>
              </div>
            );
          })}
        </nav>

        {detail?.emergency_flag_detected && step !== "submitted" && (
          <EmergencyAlertBanner
            copy={copy}
            onExpressFinish={() => setStep("review")}
            onStopAndSeekHelp={handleResetSession}
          />
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]"
          >
            {error}
          </div>
        )}

        {step === "language" && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-6 animate-enter">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-[28px] font-semibold text-[var(--text-primary)] leading-snug">
                तुमची भाषा निवडा / अपनी भाषा चुनें
              </h1>
              <p className="text-base text-[var(--text-secondary)]">
                Choose Marathi or Hindi to speak naturally about your health concern.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => {
                  setLanguage("mr");
                  setStep("consent");
                }}
                className="min-h-[96px] rounded-xl border border-[var(--brand-tint-border)] bg-[var(--brand-tint)] p-5 text-left hover:border-[var(--brand-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] cursor-pointer transition-colors"
              >
                <span className="block text-2xl font-semibold text-[var(--brand-accent-ink)]">
                  मराठी
                </span>
                <span className="text-sm font-medium text-[var(--text-secondary)] mt-1 block">
                  Marathi मध्ये पुढे जा
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLanguage("hi");
                  setStep("consent");
                }}
                className="min-h-[96px] rounded-xl border border-[var(--pine-border)] bg-[var(--pine-tint)] p-5 text-left hover:border-[var(--pine-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pine-primary)] cursor-pointer transition-colors"
              >
                <span className="block text-2xl font-semibold text-[var(--pine-ink)]">
                  हिन्दी
                </span>
                <span className="text-sm font-medium text-[var(--text-secondary)] mt-1 block">
                  Hindi में आगे बढ़ें
                </span>
              </button>
            </div>
            <p className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-sm text-[var(--text-secondary)]">
              {copy.nonDiagnosticNotice}
            </p>
          </section>
        )}

        {step === "consent" && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-6 animate-enter">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-6 w-6 text-[var(--brand-primary)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{copy.consentTitle}</h1>
            </div>
            <ul className="space-y-3 text-base text-[var(--text-secondary)] list-disc pl-5 leading-relaxed">
              {copy.consentPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <label className="flex items-start gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-5 w-5 accent-[var(--brand-primary)]"
              />
              <span className="text-base font-medium text-[var(--text-primary)]">
                {copy.consentCheckbox}
              </span>
            </label>
            <button
              type="button"
              disabled={!consentChecked || submitting}
              onClick={handleConsentSubmit}
              className="w-full min-h-[48px] rounded-[10px] bg-[var(--brand-primary)] px-6 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              {submitting ? copy.micProcessing : copy.consentButton}
            </button>
          </section>
        )}

        {step === "voice" && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-5 animate-enter">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold text-[var(--text-primary)]">{copy.voiceTitle}</h1>
              <p className="text-base text-[var(--text-secondary)]">{copy.voiceSubtitle}</p>
            </div>
            <VoiceRecorderButton
              language={language}
              copy={copy}
              disabled={submitting}
              showSampleChips
              onTranscriptReady={handleInitialTranscript}
            />
          </section>
        )}

        {step === "followup" && nextQuestion && (
          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-5 animate-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-[var(--brand-tint)] border border-[var(--brand-tint-border)] px-2.5 py-1 text-xs font-medium text-[var(--brand-accent-ink)]">
                {nextQuestion.topicLabel}
              </span>
              <button
                type="button"
                onClick={() => setStep("review")}
                className="min-h-[36px] text-sm font-medium text-[var(--brand-primary)] hover:underline cursor-pointer"
              >
                {copy.skipToReview}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-[var(--text-muted)]">{copy.followupTitle}</p>
              <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)] leading-snug">
                {nextQuestion.promptPatientLang}
              </h1>
              <p className="text-sm text-[var(--text-muted)]">{copy.answerVoiceHint}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFollowupAnswer(copy.quickNo, "no")}
                className="min-h-[44px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer transition-colors"
              >
                {copy.quickNo}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFollowupAnswer(copy.quickUnknown, "unknown")}
                className="min-h-[44px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer transition-colors"
              >
                {copy.quickUnknown}
              </button>
            </div>

            <VoiceRecorderButton
              key={nextQuestion.id}
              language={language}
              copy={copy}
              disabled={submitting}
              onTranscriptReady={(text) => handleFollowupAnswer(text)}
            />
          </section>
        )}

        {step === "review" && detail && (
          <ReviewEditStep
            detail={detail}
            language={language}
            copy={copy}
            onUpdated={setDetail}
            onProceedToConfirm={() => setStep("confirm")}
          />
        )}

        {step === "confirm" && detail && (
          <ConfirmSubmitStep
            detail={detail}
            language={language}
            copy={copy}
            onBackToEdit={() => setStep("review")}
            onConfirmed={handleConfirmedReceipt}
          />
        )}

        {step === "submitted" && (
          <section className="rounded-2xl border border-[var(--pine-border)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_1px_3px_rgba(17,24,39,0.04)] text-center space-y-5 animate-enter">
            <CheckCircle2 className="mx-auto h-12 w-12 text-[var(--pine-primary)]" strokeWidth={1.5} aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">{copy.submittedTitle}</h1>
            <p className="text-base text-[var(--text-secondary)]">{copy.submittedSubtitle}</p>
            {submittedCode && (
              <div className="inline-block rounded-xl border border-[var(--pine-border)] bg-[var(--pine-tint)] px-6 py-4 space-y-1">
                <span className="block text-xs font-medium text-[var(--pine-ink)]">
                  {copy.consultationIdLabel}
                </span>
                <span className="font-mono-id text-2xl sm:text-3xl font-semibold text-[var(--pine-ink)]">
                  {submittedCode}
                </span>
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetSession}
                className="min-h-[48px] rounded-[10px] bg-[var(--brand-primary)] px-6 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer transition-colors"
              >
                {copy.doneNewPatientButton}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
