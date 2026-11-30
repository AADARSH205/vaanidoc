import { z } from "zod";
import { APPROVED_QUESTION_IDS, QUESTION_BANK } from "@/lib/clinical/question-bank";
import type {
  DoctorLanguage,
  FieldStatus,
  LocalizedSummary,
  PatientLanguage,
  QuestionId,
  StructuredSummary,
  TriStateField,
  UncertainSegment,
} from "@/lib/clinical/types";

export function inferStatusFromAnswerText(text: string): FieldStatus {
  const t = text.trim().toLowerCase();
  if (!t) return "not_reported";
  if (
    /^(नाही|नहीं|no|none|nothing)$/i.test(t) ||
    /अॅलर्जी नाही|एलर्जी नहीं|दवाई नहीं|गोळी नाही|औषध नाही/i.test(t)
  ) {
    return "no";
  }
  if (/माहित नाही|पता नहीं|मालूम नहीं|don't know|not sure/i.test(t)) {
    return "unknown";
  }
  return "reported";
}

export const FieldStatusSchema = z.enum(["reported", "no", "unknown", "not_reported"]);

export const TriStateFieldSchema = z.object({
  status: FieldStatusSchema,
  value: z.string().nullable().default(null),
  source_ref: z.string().nullable().default(null),
  source_quote: z.string().nullable().default(null),
  uncertain: z.boolean().default(false),
  uncertainty_note: z.string().nullable().default(null),
});

export const UncertainSegmentSchema = z.object({
  text: z.string(),
  reason: z.string(),
  source: z.string(),
});

export const IntakeAnalysisOutputSchema = z.object({
  english_translation: z.string(),
  patient_language_summary: z.string(),
  uncertain_segments: z.array(UncertainSegmentSchema).default([]),
  emergency_red_flag: z.boolean().default(false),
  structured_fields: z.record(z.string(), TriStateFieldSchema).default({}),
  next_question_id: z.string().nullable().default(null),
});

export type RawIntakeAnalysisOutput = z.infer<typeof IntakeAnalysisOutputSchema>;

const DIAGNOSTIC_OR_PRESCRIPTIVE_PATTERNS = [
  /\b(diagnosed with|diagnosis is|likely has|probable diagnosis|suffering from)\b/i,
  /\b(prescribe|prescription|take \d+\s?mg|start antibiotics|take paracetamol|take ibuprofen|medication recommended)\b/i,
  /\b(urgent triage level|triage category|emergency priority score)\b/i,
  /(निदान[:\s]|तुम्हाला .* (आजार|संसर्ग|न्यूमोनिया|डेंग्यू) झाला|अँटिबायोटिक सुरू|गोळी घ्या|औषध घ्या)/i,
  /(आपको .* (रोग|संक्रमण|निमोनिया|डेंगू) हुआ|दवाई लें|दवा शुरू करें|एंटीबायोटिक लें)/i,
];

export function containsDiagnosticOrPrescriptiveLeak(text: string): boolean {
  return DIAGNOSTIC_OR_PRESCRIPTIVE_PATTERNS.some((re) => re.test(text));
}

export function stripDiagnosticOrPrescriptiveSentences(text: string): string {
  const sentences = text.split(/(?<=[.!?।])\s+/);
  const safe = sentences.filter((s) => !containsDiagnosticOrPrescriptiveLeak(s));
  return safe.length > 0
    ? safe.join(" ").trim()
    : "Patient-reported symptom intake recorded for clinician review.";
}

export function normalizeTriStateField(field?: Partial<TriStateField> | null): TriStateField {
  const status = field?.status ?? "not_reported";
  const rawValue = typeof field?.value === "string" ? field.value.trim() : null;
  const safeValue =
    status === "reported" && rawValue
      ? containsDiagnosticOrPrescriptiveLeak(rawValue)
        ? stripDiagnosticOrPrescriptiveSentences(rawValue)
        : rawValue
      : null;

  return {
    status: status === "reported" && !safeValue ? "not_reported" : status,
    value: safeValue,
    source_ref: field?.source_ref ?? null,
    source_quote: field?.source_quote ?? null,
    uncertain: Boolean(field?.uncertain),
    uncertainty_note: field?.uncertainty_note ?? null,
  };
}

export function normalizeStructuredSummary(
  rawFields: Record<string, Partial<TriStateField>> | undefined
): StructuredSummary {
  const result = {} as StructuredSummary;
  for (const id of APPROVED_QUESTION_IDS) {
    result[id] = normalizeTriStateField(rawFields?.[id]);
  }
  return result;
}

export interface SanitizedAnalysisResult {
  englishTranslation: string;
  uncertainSegments: UncertainSegment[];
  emergencyRedFlag: boolean;
  structuredSummary: StructuredSummary;
  nextQuestionId: QuestionId | null;
  localizedPatientSummary: LocalizedSummary;
}

export function buildLocalizedSummaryFromStructured(
  summary: StructuredSummary,
  narrative: string,
  lang: DoctorLanguage,
  localizedFieldOverrides?: Partial<Record<QuestionId, string | null>>
): LocalizedSummary {
  const statusTexts: Record<DoctorLanguage, Record<TriStateField["status"], string>> = {
    en: {
      reported: "Patient reported",
      no: "No (patient denied)",
      unknown: "Unknown to patient",
      not_reported: "Not reported",
    },
    hi: {
      reported: "मरीज़ ने बताया",
      no: "नहीं (मरीज़ ने मना किया)",
      unknown: "मरीज़ को जानकारी नहीं",
      not_reported: "जानकारी दर्ज नहीं",
    },
    mr: {
      reported: "रुग्णाने सांगितले",
      no: "नाही (रुग्णाने नकारले)",
      unknown: "रुग्णाला माहित नाही",
      not_reported: "नोंदवलेले नाही",
    },
  };

  const headlines: Record<DoctorLanguage, string> = {
    en: "Patient-Reported Pre-Consultation Summary (Not a clinical diagnosis)",
    hi: "मरीज़ द्वारा बताई गई जानकारी का सारांश (यह मेडिकल निदान नहीं है)",
    mr: "रुग्णाने सांगितलेली माहितीचा सारांश (हे वैद्यकीय निदान नाही)",
  };

  const fields = {} as LocalizedSummary["fields"];
  for (const id of APPROVED_QUESTION_IDS) {
    const f = summary[id];
    const label = QUESTION_BANK[id].topicLabel[lang];
    const overrideVal = localizedFieldOverrides?.[id];
    const reportedVal =
      overrideVal && overrideVal.trim() ? overrideVal.trim() : f.value;
    fields[id] = {
      label,
      status: f.status,
      value: f.status === "reported" ? reportedVal : statusTexts[lang][f.status],
      source_ref: f.source_ref,
      source_quote: f.source_quote,
      uncertain: f.uncertain,
      uncertainty_note: f.uncertainty_note,
    };
  }

  return {
    language: lang,
    headline: headlines[lang],
    narrative: stripDiagnosticOrPrescriptiveSentences(narrative),
    fields,
    generatedAt: new Date().toISOString(),
  };
}

export function sanitizeAnalysisResult(
  raw: RawIntakeAnalysisOutput,
  answeredIds: QuestionId[],
  patientLanguage: PatientLanguage,
  patientFieldOverrides?: Partial<Record<QuestionId, string | null>>
): SanitizedAnalysisResult {
  const structuredSummary = normalizeStructuredSummary(raw.structured_fields);
  const answeredSet = new Set<QuestionId>(answeredIds);

  let nextQuestionId: QuestionId | null = null;
  if (
    raw.next_question_id &&
    (APPROVED_QUESTION_IDS as readonly string[]).includes(raw.next_question_id) &&
    !answeredSet.has(raw.next_question_id as QuestionId) &&
    // Never re-ask a topic already reported, denied, or marked unknown
    structuredSummary[raw.next_question_id as QuestionId].status === "not_reported"
  ) {
    nextQuestionId = raw.next_question_id as QuestionId;
  } else {
    // Pick next unanswered topic missing from structured summary (max 5 follow-ups)
    const fallbackNext = APPROVED_QUESTION_IDS.find(
      (id) => !answeredSet.has(id) && structuredSummary[id].status === "not_reported"
    );
    if (fallbackNext && answeredIds.length < 5) {
      nextQuestionId = fallbackNext;
    }
  }

  const safeEnglish = stripDiagnosticOrPrescriptiveSentences(raw.english_translation);
  const safePatientNarrative = stripDiagnosticOrPrescriptiveSentences(raw.patient_language_summary);

  const fallbackOverrides: Partial<Record<QuestionId, string | null>> = {};
  for (const id of APPROVED_QUESTION_IDS) {
    const f = structuredSummary[id];
    if (f.status === "reported") {
      fallbackOverrides[id] =
        patientFieldOverrides?.[id] ?? f.source_quote ?? f.value;
    }
  }

  return {
    englishTranslation: safeEnglish,
    uncertainSegments: raw.uncertain_segments,
    emergencyRedFlag: Boolean(raw.emergency_red_flag),
    structuredSummary,
    nextQuestionId,
    localizedPatientSummary: buildLocalizedSummaryFromStructured(
      structuredSummary,
      safePatientNarrative,
      patientLanguage,
      fallbackOverrides
    ),
  };
}
