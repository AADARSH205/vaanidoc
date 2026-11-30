export type PatientLanguage = "mr" | "hi" | "en";
export type DoctorLanguage = "en" | "hi" | "mr";
export type ConsultationStatus = "draft" | "submitted" | "reviewed";
export type FieldStatus = "reported" | "no" | "unknown" | "not_reported";

export type QuestionId =
  | "main_concern"
  | "symptom_location"
  | "duration"
  | "severity"
  | "associated_symptoms"
  | "current_medications"
  | "allergies"
  | "relevant_history";

export interface TriStateField {
  status: FieldStatus;
  value: string | null;
  source_ref: string | null;
  source_quote: string | null;
  uncertain: boolean;
  uncertainty_note: string | null;
}

export type StructuredSummary = Record<QuestionId, TriStateField>;

export interface UncertainSegment {
  text: string;
  reason: string;
  source: string;
}

export interface LocalizedSummary {
  language: DoctorLanguage;
  headline: string;
  narrative: string;
  fields: Record<
    QuestionId,
    {
      label: string;
      status: FieldStatus;
      value: string | null;
      source_ref: string | null;
      source_quote: string | null;
      uncertain: boolean;
      uncertainty_note: string | null;
    }
  >;
  generatedAt: string;
}

export interface ConsultationAnswerRecord {
  id: string;
  consultation_id: string;
  question_id: QuestionId;
  question_text_patient_lang: string;
  question_text_en: string;
  answer_status: FieldStatus;
  original_answer: string;
  edited_answer: string;
  english_translation: string;
  uncertain: boolean;
  uncertainty_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface CorrectionRecord {
  id: string;
  consultation_id: string;
  target_type: "transcript" | "answer";
  target_key: string;
  previous_text: string;
  new_text: string;
  edit_source: "text" | "voice";
  created_at: string;
}

export interface DoctorNoteRecord {
  id: string;
  consultation_id: string;
  doctor_user_id: string;
  doctor_name?: string;
  note_text: string;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  consultation_id: string | null;
  actor_type: "patient" | "doctor" | "system";
  actor_id: string;
  action: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface DoctorProfileRecord {
  user_id: string;
  clinic_id: string;
  full_name: string;
  preferred_language: DoctorLanguage;
  created_at: string;
}

export interface ConsultationAudioPayload {
  audioBase64: string;
  mimeType: string;
  durationMs: number;
}

export interface ConsultationRecord {
  id: string;
  consultation_code: string;
  clinic_id: string;
  session_token_hash?: string;
  patient_language: PatientLanguage;
  consent_given: boolean;
  consent_timestamp: string;
  status: ConsultationStatus;
  original_transcript: string;
  edited_transcript: string;
  english_translation: string;
  uncertain_segments: UncertainSegment[];
  emergency_flag_detected: boolean;
  structured_summary: StructuredSummary;
  patient_summary: LocalizedSummary | null;
  translated_summaries: Partial<Record<DoctorLanguage, LocalizedSummary>>;
  idempotency_key?: string | null;
  patient_confirmed: boolean;
  patient_confirmed_at: string | null;
  reviewed_at: string | null;
  reviewed_by: string | null;
  /** Set when the patient's opening complaint recording was stored (see migration 003). */
  intake_audio_duration_ms?: number | null;
  created_at: string;
  updated_at: string;
}

export interface ConsultationDetail extends ConsultationRecord {
  answers: ConsultationAnswerRecord[];
  corrections: CorrectionRecord[];
  doctor_notes: DoctorNoteRecord[];
}
