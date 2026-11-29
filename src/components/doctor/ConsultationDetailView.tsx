"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  Info,
  Quote,
} from "lucide-react";
import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import { isSyntheticDemoCode } from "@/lib/db/demo-seed-data";
import { formatClinicTimestamp } from "@/lib/format-date";
import type {
  ConsultationDetail,
  DoctorLanguage,
  DoctorProfileRecord,
  FieldStatus,
  LocalizedSummary,
} from "@/lib/clinical/types";
import { fetchWithTimeout } from "@/lib/http/fetch-with-timeout";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";

interface ConsultationDetailViewProps {
  initialDoctor: DoctorProfileRecord;
  initialDetail: ConsultationDetail;
  initialPreferredSummary: LocalizedSummary;
  isDemoMode: boolean;
}

const STATUS_DOT: Record<FieldStatus, { dot: string; labelText: string }> = {
  reported: { dot: "bg-[var(--brand-primary)]", labelText: "Reported" },
  no: { dot: "bg-[var(--text-muted)]", labelText: "No" },
  unknown: { dot: "bg-[var(--status-uncertain-ink)]", labelText: "Unknown" },
  not_reported: { dot: "bg-[var(--border-strong)]", labelText: "Not reported" },
};

export function ConsultationDetailView({
  initialDoctor,
  initialDetail,
  initialPreferredSummary,
  isDemoMode,
}: ConsultationDetailViewProps) {
  const [doctor, setDoctor] = useState(initialDoctor);
  const [detail, setDetail] = useState(initialDetail);
  const [preferredSummary, setPreferredSummary] = useState(initialPreferredSummary);
  const [noteText, setNoteText] = useState("");
  const [markReviewed, setMarkReviewed] = useState(true);
  const [savingNote, setSavingNote] = useState(false);
  const [switchingLang, setSwitchingLang] = useState(false);
  const [langError, setLangError] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [noteSavedToast, setNoteSavedToast] = useState(false);

  const synthetic = isSyntheticDemoCode(detail.consultation_code);

  const fieldCounts = useMemo(() => {
    let reported = 0;
    let denied = 0;
    let unknown = 0;
    let missing = 0;
    for (const id of APPROVED_QUESTION_IDS) {
      const st = preferredSummary.fields[id]?.status;
      if (st === "reported") reported += 1;
      else if (st === "no") denied += 1;
      else if (st === "unknown") unknown += 1;
      else missing += 1;
    }
    return { reported, denied, unknown, missing };
  }, [preferredSummary]);

  async function handleLanguageSwitch(lang: DoctorLanguage) {
    setSwitchingLang(true);
    setLangError(null);
    try {
      const prefRes = await fetchWithTimeout("/api/doctor/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 10_000,
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      if (!prefRes.ok) throw new Error("pref_failed");
      const prefData = (await prefRes.json()) as { profile: DoctorProfileRecord };
      setDoctor(prefData.profile);

      const detailRes = await fetchWithTimeout(`/api/doctor/consultations/${detail.id}`, {
        timeoutMs: 25_000,
      });
      if (!detailRes.ok) throw new Error("detail_failed");
      const refreshed = (await detailRes.json()) as {
        detail: ConsultationDetail;
        preferredSummary: LocalizedSummary;
      };
      setDetail(refreshed.detail);
      setPreferredSummary(refreshed.preferredSummary);
    } catch {
      setLangError("Could not switch summary language. Please retry.");
    } finally {
      setSwitchingLang(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    setNoteError(null);
    setNoteSavedToast(false);
    try {
      const res = await fetchWithTimeout(`/api/doctor/consultations/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 15_000,
        body: JSON.stringify({ noteText: noteText.trim(), markReviewed }),
      });
      if (!res.ok) throw new Error("note_failed");
      const json = (await res.json()) as { detail: ConsultationDetail };
      setDetail(json.detail);
      setNoteText("");
      setNoteSavedToast(true);
    } catch {
      setNoteError("Could not save clinical note. Please retry.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/doctor"
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              Queue
            </Link>
            <span className="hidden sm:inline-block">
              <BrandMark size="sm" />
            </span>
            <div className="pl-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="font-mono-id rounded-md bg-[var(--bg-raised)] px-2.5 py-0.5 text-base font-medium text-[var(--text-primary)]">
                  {detail.consultation_code}
                </span>
                {synthetic && (
                  <span className="rounded-md bg-[var(--status-uncertain-bg)] border border-[var(--status-uncertain-border)] px-2 py-0.5 text-xs font-medium text-[var(--status-uncertain-ink)]">
                    Synthetic sample
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      detail.status === "reviewed"
                        ? "bg-[var(--pine-primary)]"
                        : "bg-[var(--brand-primary)]"
                    }`}
                    aria-hidden="true"
                  />
                  {detail.status === "reviewed" ? "Reviewed" : "Pending review"}
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] tabular-nums mt-0.5">
                Patient confirmed:{" "}
                {detail.patient_confirmed_at
                  ? formatClinicTimestamp(detail.patient_confirmed_at)
                  : "Not recorded"}
              </p>
            </div>
          </div>

          <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-2">
            Summary language
            <select
              disabled={switchingLang}
              value={doctor.preferred_language}
              onChange={(e) => handleLanguageSwitch(e.target.value as DoctorLanguage)}
              className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none disabled:opacity-50"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8 py-6 sm:py-8 grid gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-6">
          {synthetic && (
            <div className="rounded-xl border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-uncertain-ink)] flex items-start gap-2.5">
              <Info className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
              <span>
                Synthetic sample record: fictional patient data created for outpatient clinic demonstration.
              </span>
            </div>
          )}

          {langError && (
            <div role="alert" className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]">
              {langError}
            </div>
          )}

          {detail.emergency_flag_detected && (
            <div
              role="alert"
              className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] p-4 text-[var(--status-emergency-ink)] flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
              <div className="text-sm">
                <p className="font-semibold">Urgent symptoms mentioned (patient-reported, not triaged)</p>
                <p>Verify the patient transcript below during clinical assessment.</p>
              </div>
            </div>
          )}

          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-4">
            <div className="border-b border-[var(--border-hairline)] pb-3 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-medium text-[var(--brand-primary)]">
                  Patient-reported via intake assistant (not a diagnosis)
                </p>
                <span className="text-xs text-[var(--text-muted)] tabular-nums">
                  {fieldCounts.reported} reported · {fieldCounts.denied} no · {fieldCounts.unknown} unknown · {fieldCounts.missing} missing
                </span>
              </div>
              <h2 className="text-xl font-semibold text-[var(--text-primary)]">
                {preferredSummary.headline}
              </h2>
            </div>

            <p className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-4 text-base text-[var(--text-primary)] leading-relaxed">
              {preferredSummary.narrative}
            </p>

            {detail.uncertain_segments.length > 0 && (
              <div className="rounded-xl border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] p-4 text-[var(--status-uncertain-ink)] space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  Uncertain or unclear segments
                </div>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {detail.uncertain_segments.map((seg, i) => (
                    <li key={`${seg.source}-${i}`}>
                      &ldquo;{seg.text}&rdquo;: {seg.reason} ({seg.source})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {APPROVED_QUESTION_IDS.map((id) => {
                const f = preferredSummary.fields[id];
                const meta = STATUS_DOT[f.status];
                const isMissing = f.status === "not_reported";
                const isUncertain = f.uncertain || f.status === "unknown";
                return (
                  <div
                    key={id}
                    className={`rounded-xl border p-3.5 space-y-1.5 ${
                      isUncertain
                        ? "border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)]/45"
                        : isMissing
                          ? "border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[var(--text-muted)]">{f.label}</span>
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
                        <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                        {meta.labelText}
                      </span>
                    </div>
                    <p
                      className={`text-sm font-medium ${
                        isMissing ? "text-[var(--text-muted)]" : "text-[var(--text-primary)]"
                      }`}
                    >
                      {f.value ?? "Not reported"}
                    </p>
                    {f.source_quote && (
                      <p className="text-xs text-[var(--text-muted)] flex items-start gap-1">
                        <Quote className="h-3 w-3 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                        <span>
                          {f.source_quote} ({f.source_ref})
                        </span>
                      </p>
                    )}
                    {f.uncertain && f.uncertainty_note && (
                      <p className="text-xs font-medium text-[var(--status-uncertain-ink)]">
                        {f.uncertainty_note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-4">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <FileText className="h-5 w-5 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              Original patient words and follow-up answers
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                <span className="text-xs font-medium text-[var(--text-muted)] block">
                  Original transcript ({detail.patient_language === "mr" ? "Marathi" : "Hindi"})
                </span>
                <p className="text-base text-[var(--text-primary)]">
                  {detail.original_transcript || "Not recorded"}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-muted)] block">
                  Verified transcript and English translation
                </span>
                <p className="text-base text-[var(--text-primary)]">
                  {detail.edited_transcript || "Not recorded"}
                </p>
                <p className="text-sm text-[var(--text-secondary)] pt-1.5 border-t border-[var(--border-hairline)]">
                  {detail.english_translation || "Translation unavailable"}
                </p>
              </div>
            </div>

            {detail.answers.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-sm font-medium text-[var(--text-secondary)]">Follow-up answers</h3>
                <div className="space-y-2">
                  {detail.answers.map((ans) => (
                    <div
                      key={ans.id}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm space-y-1"
                    >
                      <p className="font-medium text-[var(--text-primary)]">{ans.question_text_en}</p>
                      <p className="text-[var(--text-secondary)]">
                        Verified ({ans.answer_status}): {ans.edited_answer || "Not reported"}
                      </p>
                      {ans.original_answer !== ans.edited_answer && (
                        <p className="text-xs text-[var(--text-muted)]">
                          Original answer: {ans.original_answer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detail.corrections.length > 0 && (
              <div className="space-y-2 pt-3 border-t border-[var(--border-hairline)]">
                <h3 className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                  <History className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
                  Correction history ({detail.corrections.length})
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  {detail.corrections.map((c) => (
                    <li
                      key={c.id}
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-[var(--text-secondary)]"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        [{c.target_key}, {c.edit_source}]
                      </span>{" "}
                      <span className="line-through text-[var(--text-muted)]">{c.previous_text}</span>{" "}
                      →{" "}
                      <span className="font-medium text-[var(--text-primary)]">{c.new_text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        <aside className="lg:col-span-5 rounded-2xl border border-[var(--doctor-border)] border-t-[3px] border-t-[var(--brand-primary)] bg-[var(--doctor-surface)] p-5 sm:p-6 shadow-[0_1px_3px_rgba(17,24,39,0.04)] space-y-5">
          <div className="border-b border-[var(--doctor-border)] pb-3 space-y-1">
            <p className="text-xs font-medium text-[var(--brand-primary)]">
              Clinician-authored section (separate from AI summary)
            </p>
            <h2 className="text-xl font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
              Clinical notes and sign-off
            </h2>
          </div>

          {noteSavedToast && (
            <div
              role="status"
              className="rounded-lg border border-[var(--pine-border)] bg-[var(--pine-tint)] px-3 py-2 text-sm text-[var(--pine-ink)] flex items-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span>Clinical note saved.</span>
            </div>
          )}

          {noteError && (
            <div role="alert" className="rounded-lg border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-3 py-2 text-sm text-[var(--status-emergency-ink)]">
              {noteError}
            </div>
          )}

          <form onSubmit={handleAddNote} className="space-y-3">
            <label htmlFor="doctor-note-input" className="block text-sm font-medium text-[var(--text-primary)]">
              Add clinical note
            </label>
            <textarea
              id="doctor-note-input"
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write exam findings, assessment, or next steps"
              className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
            />
            <label className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={markReviewed}
                onChange={(e) => setMarkReviewed(e.target.checked)}
                className="h-4 w-4 accent-[var(--brand-primary)]"
              />
              Mark intake as reviewed
            </label>
            <button
              type="submit"
              disabled={!noteText.trim() || savingNote}
              className="w-full min-h-[44px] rounded-[10px] bg-[var(--brand-primary)] px-4 py-2.5 text-sm sm:text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-40 cursor-pointer transition-colors"
            >
              {savingNote
                ? "Saving note..."
                : markReviewed
                  ? "Save note and mark reviewed"
                  : "Save clinical note"}
            </button>
          </form>

          <div className="space-y-3 pt-3 border-t border-[var(--doctor-border)]">
            <h3 className="text-sm font-medium text-[var(--text-primary)]">
              Saved clinical notes ({detail.doctor_notes.length})
            </h3>
            {detail.doctor_notes.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No clinical notes added yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.doctor_notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-primary)]">
                        {n.doctor_name || doctor.full_name}
                      </span>
                      <span className="tabular-nums">{formatClinicTimestamp(n.created_at)}</span>
                    </div>
                    <p className="text-sm sm:text-base text-[var(--text-primary)] whitespace-pre-wrap">
                      {n.note_text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {detail.status === "reviewed" && detail.reviewed_at && (
            <div className="rounded-xl bg-[var(--pine-tint)] border border-[var(--pine-border)] p-3 text-xs font-medium text-[var(--pine-ink)] flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              <span className="tabular-nums">
                Reviewed on {formatClinicTimestamp(detail.reviewed_at)}
              </span>
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
