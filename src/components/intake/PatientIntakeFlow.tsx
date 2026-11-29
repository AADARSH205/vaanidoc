"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import type { ConsultationDetail, PatientLanguage } from "@/lib/clinical/types";
import type { FormattedNextQuestion } from "@/lib/ai/intake-coordinator";
import { getPatientCopy } from "@/lib/i18n/patient";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { VoiceRecorderButton } from "@/components/intake/VoiceRecorderButton";
import { EmergencyAlertBanner } from "@/components/intake/EmergencyAlertBanner";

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
  const [confirmChecked, setConfirmChecked] = useState(false);

  const copy = getPatientCopy(language);

  useEffect(() => {
    if (initialSubmittedCode) {
      setLoading(false);
      return;
    }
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
    await fetch("/api/consultations/reset", { method: "POST" });
    setDetail(null);
    setNextQuestion(null);
    setConsentChecked(false);
    setConfirmChecked(false);
    setSubmittedCode(null);
    setError(null);
    if (typeof window !== "undefined") {
      window.history.replaceState({}, "", "/intake");
    }
    setStep("language");
  }

  async function handleQuickConfirm() {
    if (!detail || !confirmChecked) return;
    setSubmitting(true);
    setError(null);
    try {
      const idempotencyKey = `confirm-${detail.id}`;
      const res = await fetch(`/api/consultations/${detail.id}/confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idempotencyKey }),
      });
      if (!res.ok) throw new Error("confirm_failed");
      const receipt = (await res.json()) as { consultationCode: string };
      setSubmittedCode(receipt.consultationCode);
      setDetail(null);
      if (typeof window !== "undefined") {
        window.history.replaceState({}, "", `/intake?submitted=${receipt.consultationCode}`);
      }
      setStep("submitted");
    } catch {
      setError(copy.genericError);
    } finally {
      setSubmitting(false);
    }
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
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-primary)]" />
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {isDemoMode && <DemoModeBanner text={copy.demoModeBanner} />}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3.5 gap-3">
          <Link href="/" className="text-lg font-bold text-[var(--brand-primary)]">
            {copy.appName}
          </Link>
          <button
            type="button"
            onClick={handleResetSession}
            className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {copy.newPatientReset}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:py-8 space-y-6">
        <nav aria-label="Progress" className="grid grid-cols-6 gap-1.5">
          {copy.stepLabels.map((label, idx) => {
            const current = stepIndex[step];
            const active = idx === current;
            const completed = idx < current || step === "submitted";
            return (
              <div key={label} className="space-y-1 text-center">
                <div
                  className={`h-2 rounded-full ${
                    completed || active ? "bg-[var(--brand-primary)]" : "bg-slate-200"
                  }`}
                />
                <span
                  className={`block text-xs font-medium ${
                    active ? "text-[var(--brand-primary)] font-bold" : "text-slate-500"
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
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-base text-red-900">
            {error}
          </div>
        )}

        {step === "language" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                तुमची भाषा निवडा / अपनी भाषा चुनें
              </h1>
              <p className="text-base sm:text-lg text-[var(--text-muted)]">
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
                className="min-h-[88px] rounded-2xl border-2 border-teal-600 bg-teal-50/50 p-5 text-left hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-500 cursor-pointer"
              >
                <span className="block text-2xl font-bold text-teal-900">मराठी</span>
                <span className="text-base text-teal-800">Marathi मध्ये पुढे जा</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLanguage("hi");
                  setStep("consent");
                }}
                className="min-h-[88px] rounded-2xl border-2 border-sky-700 bg-sky-50/50 p-5 text-left hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
              >
                <span className="block text-2xl font-bold text-sky-950">हिन्दी</span>
                <span className="text-base text-sky-900">Hindi में आगे बढ़ें</span>
              </button>
            </div>
            <p className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-[var(--text-muted)]">
              {copy.nonDiagnosticNotice}
            </p>
          </section>
        )}

        {step === "consent" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-7 w-7 text-[var(--brand-primary)] shrink-0" aria-hidden="true" />
              <h1 className="text-2xl font-bold text-slate-900">{copy.consentTitle}</h1>
            </div>
            <ul className="space-y-3 text-base sm:text-lg text-slate-700 list-disc pl-5">
              {copy.consentPoints.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-1 h-6 w-6 accent-[var(--brand-primary)]"
              />
              <span className="text-base sm:text-lg font-medium text-slate-900">
                {copy.consentCheckbox}
              </span>
            </label>
            <button
              type="button"
              disabled={!consentChecked || submitting}
              onClick={handleConsentSubmit}
              className="w-full min-h-[52px] rounded-xl bg-[var(--brand-primary)] px-6 py-3 text-lg font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-40 cursor-pointer"
            >
              {submitting ? copy.micProcessing : copy.consentButton}
            </button>
          </section>
        )}

        {step === "voice" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold text-slate-900">{copy.voiceTitle}</h1>
              <p className="text-base sm:text-lg text-[var(--text-muted)]">{copy.voiceSubtitle}</p>
            </div>
            <VoiceRecorderButton
              language={language}
              copy={copy}
              disabled={submitting}
              onTranscriptReady={handleInitialTranscript}
            />
          </section>
        )}

        {step === "followup" && nextQuestion && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full bg-teal-50 border border-teal-200 px-3 py-1 text-xs font-semibold text-teal-800">
                {nextQuestion.topicLabel}
              </span>
              <button
                type="button"
                onClick={() => setStep("review")}
                className="min-h-[44px] text-sm font-semibold text-[var(--brand-accent)] hover:underline cursor-pointer"
              >
                {copy.skipToReview}
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-[var(--text-muted)]">{copy.followupTitle}</p>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
                {nextQuestion.promptPatientLang}
              </h1>
              <p className="text-sm text-slate-500">{copy.answerVoiceHint}</p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFollowupAnswer(copy.quickNo, "no")}
                className="min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                {copy.quickNo}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleFollowupAnswer(copy.quickUnknown, "unknown")}
                className="min-h-[48px] rounded-xl border border-slate-300 bg-slate-50 px-5 py-2.5 text-base font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                {copy.quickUnknown}
              </button>
            </div>

            <VoiceRecorderButton
              language={language}
              copy={copy}
              disabled={submitting}
              onTranscriptReady={(text) => handleFollowupAnswer(text)}
            />
          </section>
        )}

        {step === "review" && detail && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <h1 className="text-2xl font-bold text-slate-900">{copy.reviewTitle}</h1>
            <p className="text-base text-[var(--text-muted)]">{copy.reviewSubtitle}</p>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-lg text-slate-900">
              {detail.edited_transcript}
            </div>
            <button
              type="button"
              onClick={() => setStep("confirm")}
              className="w-full min-h-[52px] rounded-xl bg-[var(--brand-primary)] px-6 py-3 text-lg font-semibold text-white cursor-pointer"
            >
              {copy.proceedConfirmButton}
            </button>
          </section>
        )}

        {step === "confirm" && detail && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <h1 className="text-2xl font-bold text-slate-900">{copy.confirmTitle}</h1>
            <p className="text-base text-[var(--text-muted)]">{copy.confirmSubtitle}</p>
            <div className="rounded-xl bg-teal-50/50 border border-teal-200 p-4 text-lg text-slate-900">
              {detail.translated_summaries[language]?.narrative || detail.edited_transcript}
            </div>
            <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                className="mt-1 h-6 w-6 accent-[var(--brand-primary)]"
              />
              <span className="text-base font-medium text-slate-900">{copy.confirmCheckbox}</span>
            </label>
            <button
              type="button"
              disabled={!confirmChecked || submitting}
              onClick={handleQuickConfirm}
              className="w-full min-h-[52px] rounded-xl bg-[var(--brand-primary)] px-6 py-3 text-lg font-semibold text-white disabled:opacity-40 cursor-pointer"
            >
              {copy.confirmSubmitButton}
            </button>
          </section>
        )}

        {step === "submitted" && (
          <section className="rounded-2xl border border-teal-200 bg-white p-6 sm:p-8 shadow-sm text-center space-y-5">
            <CheckCircle2 className="mx-auto h-14 w-14 text-[var(--brand-primary)]" aria-hidden="true" />
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{copy.submittedTitle}</h1>
            <p className="text-base sm:text-lg text-[var(--text-muted)]">{copy.submittedSubtitle}</p>
            {submittedCode && (
              <div className="inline-block rounded-2xl border border-teal-200 bg-teal-50 px-6 py-4">
                <span className="block text-xs font-semibold uppercase tracking-wider text-teal-800">
                  {copy.consultationIdLabel}
                </span>
                <span className="font-mono-id text-2xl sm:text-3xl font-bold text-teal-950">
                  {submittedCode}
                </span>
              </div>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleResetSession}
                className="min-h-[52px] rounded-xl bg-[var(--brand-primary)] px-6 py-3 text-lg font-semibold text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer"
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
