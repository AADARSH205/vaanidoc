"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  History,
  Quote,
} from "lucide-react";
import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import type {
  ConsultationDetail,
  DoctorLanguage,
  DoctorProfileRecord,
  FieldStatus,
  LocalizedSummary,
} from "@/lib/clinical/types";
import { DemoModeBanner } from "@/components/DemoModeBanner";

interface ConsultationDetailViewProps {
  initialDoctor: DoctorProfileRecord;
  initialDetail: ConsultationDetail;
  initialPreferredSummary: LocalizedSummary;
  isDemoMode: boolean;
}

const STATUS_BADGE: Record<FieldStatus, string> = {
  reported: "bg-sky-50 text-sky-900 border-sky-200",
  no: "bg-slate-100 text-slate-800 border-slate-300",
  unknown: "bg-amber-50 text-amber-900 border-amber-300",
  not_reported: "bg-slate-50 text-slate-500 border-slate-200",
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
  const [noteError, setNoteError] = useState<string | null>(null);

  async function handleLanguageSwitch(lang: DoctorLanguage) {
    setSwitchingLang(true);
    try {
      const prefRes = await fetch("/api/doctor/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      if (!prefRes.ok) return;
      const prefData = (await prefRes.json()) as { profile: DoctorProfileRecord };
      setDoctor(prefData.profile);

      const detailRes = await fetch(`/api/doctor/consultations/${detail.id}`);
      if (detailRes.ok) {
        const refreshed = (await detailRes.json()) as {
          detail: ConsultationDetail;
          preferredSummary: LocalizedSummary;
        };
        setDetail(refreshed.detail);
        setPreferredSummary(refreshed.preferredSummary);
      }
    } finally {
      setSwitchingLang(false);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    setNoteError(null);
    try {
      const res = await fetch(`/api/doctor/consultations/${detail.id}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteText: noteText.trim(), markReviewed }),
      });
      if (!res.ok) throw new Error("note_failed");
      const json = (await res.json()) as { detail: ConsultationDetail };
      setDetail(json.detail);
      setNoteText("");
    } catch {
      setNoteError("Could not save clinical note. Please retry.");
    } finally {
      setSavingNote(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <Link
              href="/doctor"
              className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Queue
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-id text-lg font-bold text-slate-900">
                  {detail.consultation_code}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    detail.status === "reviewed"
                      ? "bg-teal-50 text-teal-800 border-teal-200"
                      : "bg-slate-100 text-slate-700 border-slate-200"
                  }`}
                >
                  {detail.status === "reviewed" ? "Reviewed" : "Pending Review"}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Patient confirmed: {detail.patient_confirmed_at ? new Date(detail.patient_confirmed_at).toLocaleString() : "—"}
              </p>
            </div>
          </div>

          <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
            Doctor Summary Language:
            <select
              disabled={switchingLang}
              value={doctor.preferred_language}
              onChange={(e) => handleLanguageSwitch(e.target.value as DoctorLanguage)}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी (Hindi)</option>
              <option value="mr">मराठी (Marathi)</option>
            </select>
          </label>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8 grid gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: Patient-Reported + AI-Structured (Clearly labeled non-diagnostic) */}
        <div className="lg:col-span-7 space-y-6">
          {detail.emergency_flag_detected && (
            <div
              role="alert"
              className="rounded-2xl border-2 border-red-300 bg-red-50 p-4 text-red-900 flex items-start gap-3"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
              <div className="text-sm">
                <p className="font-bold">Urgent symptoms mentioned — patient-reported, not triaged</p>
                <p>Verify patient-reported transcript below during clinical assessment.</p>
              </div>
            </div>
          )}

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <span className="inline-block rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-semibold text-sky-900 mb-1">
                  Patient-Reported via VaaniDoc • Not a Diagnosis
                </span>
                <h2 className="text-xl font-bold text-slate-900">{preferredSummary.headline}</h2>
              </div>
            </div>

            <p className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-base text-slate-900 leading-relaxed">
              {preferredSummary.narrative}
            </p>

            {detail.uncertain_segments.length > 0 && (
              <div className="rounded-xl border border-amber-300 bg-[var(--status-uncertain-bg)] p-4 text-[var(--status-uncertain-ink)] space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-sm">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  Uncertain or Unclear Segments
                </div>
                <ul className="list-disc pl-5 text-sm space-y-1">
                  {detail.uncertain_segments.map((seg, i) => (
                    <li key={`${seg.source}-${i}`}>
                      &ldquo;{seg.text}&rdquo; — {seg.reason} ({seg.source})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              {APPROVED_QUESTION_IDS.map((id) => {
                const f = preferredSummary.fields[id];
                return (
                  <div
                    key={id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-600">{f.label}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase ${
                          STATUS_BADGE[f.status]
                        }`}
                      >
                        {f.status.replace("_", " ")}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900">{f.value ?? "—"}</p>
                    {f.source_quote && (
                      <p className="text-xs text-slate-500 flex items-start gap-1">
                        <Quote className="h-3 w-3 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          {f.source_quote} ({f.source_ref})
                        </span>
                      </p>
                    )}
                    {f.uncertain && f.uncertainty_note && (
                      <p className="text-xs font-medium text-amber-800">{f.uncertainty_note}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <FileText className="h-5 w-5 text-[var(--brand-accent)]" aria-hidden="true" />
              Original Patient Words &amp; Follow-up Transcript
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Preserved Original Transcript ({detail.patient_language.toUpperCase()})
                </span>
                <p className="text-base text-slate-900">{detail.original_transcript || "—"}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
                <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Patient-Verified Text &amp; English Translation
                </span>
                <p className="text-base text-slate-900">{detail.edited_transcript || "—"}</p>
                <p className="text-sm text-slate-600 pt-1 border-t border-slate-200">
                  {detail.english_translation || "—"}
                </p>
              </div>
            </div>

            {detail.answers.length > 0 && (
              <div className="space-y-2 pt-2">
                <h3 className="text-sm font-bold text-slate-700">Follow-up Q&amp;A</h3>
                <div className="space-y-2">
                  {detail.answers.map((ans) => (
                    <div
                      key={ans.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-sm space-y-1"
                    >
                      <p className="font-semibold text-slate-800">{ans.question_text_en}</p>
                      <p className="text-slate-900">
                        Verified ({ans.answer_status}): {ans.edited_answer || "—"}
                      </p>
                      {ans.original_answer !== ans.edited_answer && (
                        <p className="text-xs text-slate-500">
                          Original answer: {ans.original_answer}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detail.corrections.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <h3 className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                  <History className="h-4 w-4 text-slate-500" aria-hidden="true" />
                  Patient Correction History ({detail.corrections.length})
                </h3>
                <ul className="space-y-1.5 text-xs sm:text-sm">
                  {detail.corrections.map((c) => (
                    <li
                      key={c.id}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700"
                    >
                      <span className="font-semibold">[{c.target_key} via {c.edit_source}]</span>{" "}
                      <span className="line-through text-slate-500">{c.previous_text}</span> →{" "}
                      <span className="font-medium text-slate-900">{c.new_text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Visually Separated Doctor Notes & Clinical Sign-off */}
        <aside className="lg:col-span-5 rounded-2xl border-2 border-teal-600 bg-[var(--doctor-surface)] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="flex items-center justify-between gap-2 border-b border-teal-200 pb-3">
            <div>
              <span className="inline-block rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-semibold text-white mb-1">
                Doctor-Authored Section
              </span>
              <h2 className="text-xl font-bold text-teal-950 flex items-center gap-2">
                <ClipboardCheck className="h-5 w-5 text-teal-800" aria-hidden="true" />
                Clinical Notes &amp; Review
              </h2>
            </div>
          </div>

          {noteError && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900">
              {noteError}
            </div>
          )}

          <form onSubmit={handleAddNote} className="space-y-3">
            <label htmlFor="doctor-note-input" className="block text-sm font-semibold text-teal-950">
              Add Independent Clinical Note
            </label>
            <textarea
              id="doctor-note-input"
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter examination findings, clinical assessment, or next steps..."
              className="w-full rounded-xl border border-teal-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
            />
            <label className="flex items-center gap-2 text-sm font-medium text-teal-950 cursor-pointer">
              <input
                type="checkbox"
                checked={markReviewed}
                onChange={(e) => setMarkReviewed(e.target.checked)}
                className="h-4 w-4 accent-teal-700"
              />
              Mark intake as Reviewed
            </label>
            <button
              type="submit"
              disabled={!noteText.trim() || savingNote}
              className="w-full min-h-[48px] rounded-xl bg-teal-800 px-4 py-2.5 text-base font-semibold text-white hover:bg-teal-900 disabled:opacity-40 cursor-pointer"
            >
              {savingNote ? "Saving Note..." : markReviewed ? "Save Note & Mark Reviewed" : "Save Clinical Note"}
            </button>
          </form>

          <div className="space-y-3 pt-2 border-t border-teal-200">
            <h3 className="text-sm font-bold text-teal-950">
              Saved Clinical Notes ({detail.doctor_notes.length})
            </h3>
            {detail.doctor_notes.length === 0 ? (
              <p className="text-sm text-teal-900/70">No clinical notes added yet.</p>
            ) : (
              <div className="space-y-2.5">
                {detail.doctor_notes.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-teal-200 bg-white p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-teal-900">
                        {n.doctor_name || doctor.full_name}
                      </span>
                      <span>{new Date(n.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-sm sm:text-base text-slate-900 whitespace-pre-wrap">
                      {n.note_text}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {detail.status === "reviewed" && detail.reviewed_at && (
            <div className="rounded-xl bg-teal-100/80 border border-teal-300 p-3 text-xs font-semibold text-teal-950 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Reviewed on {new Date(detail.reviewed_at).toLocaleString()}
            </div>
          )}
        </aside>
      </main>
    </div>
  );
}
