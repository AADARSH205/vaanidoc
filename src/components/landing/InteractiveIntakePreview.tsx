"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, ArrowUpRight, Check, CheckCircle2, Pencil } from "lucide-react";
import type { DoctorLanguage } from "@/lib/clinical/types";

interface DemoScenario {
  id: string;
  code: string;
  tabLabel: string;
  patientLangLabel: string;
  spokenOriginal: string;
  correctedText: string;
  wasEdited: boolean;
  uncertainNote: string | null;
  urgentNotice: boolean;
  structured: Array<{
    topic: string;
    status: "reported" | "no" | "unknown";
    value: string;
  }>;
  doctorNotes: Record<DoctorLanguage, { headline: string; narrative: string }>;
}

const SCENARIOS: DemoScenario[] = [
  {
    id: "fever",
    code: "VD-DEMO01",
    tabLabel: "Fever & throat",
    patientLangLabel: "Marathi synthetic example",
    spokenOriginal: "तीन दिवसांपासून ताप आणि गशात दुखत आहे.",
    correctedText: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
    wasEdited: true,
    uncertainNote: "Patient took an unnamed tablet bought from a pharmacy.",
    urgentNotice: false,
    structured: [
      { topic: "Main concern", status: "reported", value: "Fever and throat pain" },
      { topic: "Duration", status: "reported", value: "3 days" },
      { topic: "Severity", status: "reported", value: "Moderate, hurts to swallow" },
      { topic: "Current meds", status: "unknown", value: "Unnamed pharmacy tablet" },
      { topic: "Allergies", status: "no", value: "No known allergies" },
    ],
    doctorNotes: {
      en: {
        headline: "Patient-reported intake (not a diagnosis)",
        narrative:
          "Three days of fever with moderate throat pain when swallowing. Took one unidentified pharmacy tablet. No known allergies.",
      },
      hi: {
        headline: "मरीज़ द्वारा बताई जानकारी (निदान नहीं)",
        narrative:
          "तीन दिन से बुख़ार और निगलते समय गले में मध्यम दर्द. दवा दुकान से ली गई एक अज्ञात गोली खाई. कोई एलर्जी नहीं.",
      },
      mr: {
        headline: "रुग्णाने नोंदवलेली माहिती (निदान नाही)",
        narrative:
          "तीन दिवसांपासून ताप आणि गिळताना घशात मध्यम दुखणे. औषध दुकानातून घेतलेली अज्ञात गोळी. कोणतीही अॅलर्जी नाही.",
      },
    },
  },
  {
    id: "cough",
    code: "VD-HN2074",
    tabLabel: "Evening cough",
    patientLangLabel: "Hindi synthetic example",
    spokenOriginal: "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
    correctedText: "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार आ रहा है।",
    wasEdited: false,
    uncertainNote: null,
    urgentNotice: false,
    structured: [
      { topic: "Main concern", status: "reported", value: "Dry cough and evening fever" },
      { topic: "Duration", status: "reported", value: "2 days" },
      { topic: "Severity", status: "reported", value: "Mild to moderate" },
      { topic: "Current meds", status: "no", value: "None taken" },
      { topic: "History", status: "reported", value: "BP medication for 4 years" },
    ],
    doctorNotes: {
      en: {
        headline: "Patient-reported intake (not a diagnosis)",
        narrative:
          "Dry cough and low-grade evening fever for two days. No cold medicines taken yet. History of daily blood pressure medication.",
      },
      hi: {
        headline: "मरीज़ द्वारा बताई जानकारी (निदान नहीं)",
        narrative:
          "दो दिन से सूखी खाँसी और शाम को हल्का बुख़ार. इसके लिए अभी कोई दवाई नहीं ली. चार साल से ब्लड प्रेशर की नियमित दवा चालू.",
      },
      mr: {
        headline: "रुग्णाने नोंदवलेली माहिती (निदान नाही)",
        narrative:
          "दोन दिवसांपासून कोरडा खोकला आणि संध्याकाळी सौम्य ताप. यावर अद्याप औषध घेतले नाही. चार वर्षांपासून रक्तदाबाची गोळी सुरू.",
      },
    },
  },
  {
    id: "urgent",
    code: "VD-UR9150",
    tabLabel: "Chest heaviness",
    patientLangLabel: "Hindi synthetic alert",
    spokenOriginal: "सुबह से सीने में भारीपन और थोड़ा चक्कर जैसा लग रहा है।",
    correctedText: "सुबह से सीने में भारीपन और थोड़ा चक्कर जैसा लग रहा है।",
    wasEdited: false,
    uncertainNote: "Prompt advises alerting staff right away without autonomous triage.",
    urgentNotice: true,
    structured: [
      { topic: "Main concern", status: "reported", value: "Chest heaviness and dizziness" },
      { topic: "Duration", status: "reported", value: "Since this morning" },
      { topic: "Symptom location", status: "reported", value: "Chest" },
      { topic: "Severity", status: "reported", value: "Moderate discomfort" },
      { topic: "Allergies", status: "unknown", value: "Unsure" },
    ],
    doctorNotes: {
      en: {
        headline: "Urgent symptoms mentioned (not triaged)",
        narrative:
          "Patient reports chest heaviness and mild dizziness since morning. Express intake completed while alerting clinic staff.",
      },
      hi: {
        headline: "तत्काल ध्यान देने योग्य लक्षण (ट्राइएज नहीं)",
        narrative:
          "मरीज़ ने सुबह से सीने में भारीपन और हल्का चक्कर बताया है. क्लिनिक स्टाफ को तुरंत सूचित करने का निर्देश दिया गया.",
      },
      mr: {
        headline: "तातडीची लक्षणे नोंदवली (ट्रायज नाही)",
        narrative:
          "सकाळपासून छातीत जडपणा आणि थोडी चक्कर येत असल्याचे रुग्णाने सांगितले. कर्मचाऱ्यांना कळवण्याची सूचना दिली आहे.",
      },
    },
  },
];

type PreviewStage = "spoken" | "structured" | "doctor";

export function InteractiveIntakePreview() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [stage, setStage] = useState<PreviewStage>("spoken");
  const [showEdited, setShowEdited] = useState(true);
  const [doctorLang, setDoctorLang] = useState<DoctorLanguage>("en");

  const active = SCENARIOS[scenarioIdx];
  const note = active.doctorNotes[doctorLang];

  return (
    <div className="w-full max-w-full rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[0_6px_24px_rgba(17,24,39,0.05)] overflow-hidden">
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-raised)] px-3.5 sm:px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Synthetic outpatient examples" className="flex flex-wrap gap-1.5">
          {SCENARIOS.map((item, idx) => {
            const selected = idx === scenarioIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setScenarioIdx(idx);
                  setShowEdited(true);
                }}
                className={`min-h-[34px] rounded-lg px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(17,24,39,0.06)] border border-[var(--border-hairline)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {item.tabLabel}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="rounded-md bg-[var(--status-uncertain-bg)] border border-[var(--status-uncertain-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-uncertain-ink)]">
            Synthetic example
          </span>
          <span className="font-mono-id rounded-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-2 py-0.5 text-xs font-medium text-[var(--brand-primary)]">
            {active.code}
          </span>
        </div>
      </div>

      <div className="border-b border-[var(--border-hairline)] px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: "spoken", label: "1. Corrected transcript" },
            { id: "structured", label: "2. Structured check" },
            { id: "doctor", label: "3. Doctor summary" },
          ] as const
        ).map((tab) => {
          const isCurrent = stage === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStage(tab.id)}
              className={`min-h-[32px] rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                isCurrent
                  ? "bg-[var(--brand-tint)] text-[var(--brand-accent-ink)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--bg-raised)] hover:text-[var(--text-primary)]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="p-5 space-y-4 min-h-[296px] flex flex-col justify-between">
        {stage === "spoken" && (
          <div className="space-y-4 animate-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                {active.patientLangLabel}
              </span>
              {active.wasEdited && (
                <button
                  type="button"
                  onClick={() => setShowEdited((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-tint)] cursor-pointer transition-colors"
                >
                  <Pencil className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  {showEdited ? "Show raw speech" : "Show patient edit"}
                </button>
              )}
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <p className="text-xs text-[var(--text-muted)]">
                {active.wasEdited && showEdited
                  ? "Patient-corrected transcript"
                  : "Original speech captured verbatim"}
              </p>
              <p className="text-lg font-medium text-[var(--text-primary)] leading-relaxed">
                {showEdited ? active.correctedText : active.spokenOriginal}
              </p>
              {active.wasEdited && showEdited && (
                <p className="text-xs text-[var(--text-secondary)] pt-1 border-t border-[var(--border-hairline)]">
                  Original preserved:{" "}
                  <span className="line-through text-[var(--text-muted)]">
                    {active.spokenOriginal}
                  </span>
                </p>
              )}
            </div>

            {active.urgentNotice ? (
              <div className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] p-3 text-xs text-[var(--status-emergency-ink)] flex items-start gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                <span>{active.uncertainNote}</span>
              </div>
            ) : active.uncertainNote ? (
              <div className="rounded-xl border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] p-3 text-xs text-[var(--status-uncertain-ink)] flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Flagged unclear: {active.uncertainNote}</span>
              </div>
            ) : (
              <div className="rounded-xl border border-[var(--pine-border)] bg-[var(--pine-tint)] p-3 text-xs text-[var(--pine-ink)] flex items-center gap-2">
                <Check className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span>All stated details confirmed without unverified assumptions.</span>
              </div>
            )}
          </div>
        )}

        {stage === "structured" && (
          <div className="space-y-2.5 animate-enter">
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Clinician-approved topics</span>
              <span>No / Unknown separated</span>
            </div>
            <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
              {active.structured.map((row) => (
                <div
                  key={row.topic}
                  className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <span className="text-xs text-[var(--text-muted)] block">{row.topic}</span>
                    <span className="font-medium text-[var(--text-primary)] truncate block">
                      {row.value}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                      row.status === "reported"
                        ? "bg-[var(--brand-tint)] text-[var(--brand-accent-ink)]"
                        : row.status === "unknown"
                          ? "bg-[var(--status-uncertain-bg)] text-[var(--status-uncertain-ink)]"
                          : "bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                    }`}
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {stage === "doctor" && (
          <div className="space-y-3.5 animate-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Switch doctor view language
              </span>
              <div className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] p-0.5">
                {(
                  [
                    { id: "en", label: "English" },
                    { id: "hi", label: "हिन्दी" },
                    { id: "mr", label: "मराठी" },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setDoctorLang(l.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      doctorLang === l.id
                        ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--doctor-border)] border-l-[3px] border-l-[var(--brand-primary)] bg-[var(--doctor-surface)] p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--brand-accent-ink)]">
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>{note.headline}</span>
              </div>
              <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
                {note.narrative}
              </p>
            </div>

            <p className="text-xs text-[var(--text-muted)]">
              Original Marathi, Hindi, or English patient words remain attached alongside clinician notes for traceability.
            </p>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
          <span className="text-[var(--text-muted)]">Fictional synthetic walkthrough data</span>
          <Link
            href="/intake"
            className="inline-flex items-center gap-1 font-medium text-[var(--brand-primary)] hover:underline"
          >
            Start real intake
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
