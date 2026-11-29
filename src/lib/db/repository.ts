import { randomUUID } from "node:crypto";
import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import { inferStatusFromAnswerText } from "@/lib/ai/schemas";
import { createConsultationCode } from "@/lib/auth/patient-session";
import { getRuntimeMode } from "@/lib/env";
import { createSupabaseServiceClient } from "@/lib/db/supabase-server";
import type {
  AuditLogRecord,
  ConsultationAnswerRecord,
  ConsultationDetail,
  ConsultationRecord,
  ConsultationStatus,
  CorrectionRecord,
  DoctorLanguage,
  DoctorNoteRecord,
  DoctorProfileRecord,
  FieldStatus,
  LocalizedSummary,
  PatientLanguage,
  QuestionId,
  StructuredSummary,
  UncertainSegment,
} from "@/lib/clinical/types";

export class ConsentRequiredError extends Error {
  constructor() {
    super("Explicit patient consent is required before starting intake.");
  }
}

export class SessionUnauthorizedError extends Error {
  constructor(message = "Unauthorized or expired patient intake session.") {
    super(message);
  }
}

export class ConsultationLockedError extends Error {
  constructor() {
    super("Consultation has already been submitted and cannot be modified.");
  }
}

export class NotFoundError extends Error {
  constructor(message = "Consultation not found.") {
    super(message);
  }
}

export function createEmptyStructuredSummary(): StructuredSummary {
  const summary = {} as StructuredSummary;
  for (const id of APPROVED_QUESTION_IDS) {
    summary[id] = {
      status: "not_reported",
      value: null,
      source_ref: null,
      source_quote: null,
      uncertain: false,
      uncertainty_note: null,
    };
  }
  return summary;
}

export interface CreateDraftInput {
  clinicId: string;
  patientLanguage: PatientLanguage;
  consentGiven: boolean;
  sessionTokenHash: string;
}

export interface UpsertAnswerInput {
  questionId: QuestionId;
  questionTextPatientLang: string;
  questionTextEn: string;
  answerStatus: FieldStatus;
  answerText: string;
  englishTranslation: string;
  uncertain: boolean;
  uncertaintyReason: string | null;
}

export interface ApplyCorrectionInput {
  targetType: "transcript" | "answer";
  targetKey: string;
  newText: string;
  editSource: "text" | "voice";
}

export interface SummaryUpdateInput {
  englishTranslation: string;
  uncertainSegments: UncertainSegment[];
  emergencyFlagDetected: boolean;
  structuredSummary: StructuredSummary;
  patientSummary?: LocalizedSummary;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sanitizePostgrestIlikeTerm(raw: string): string {
  const cleaned = raw.trim().replace(/[(),\\"\*%_]/g, " ").replace(/\s+/g, " ").trim();
  return `"%${cleaned}%"`;
}

export interface ConfirmReceipt {
  consultationId: string;
  consultationCode: string;
  status: ConsultationStatus;
  submittedAt: string;
}

export interface DoctorQueueFilters {
  status?: "all" | "submitted" | "reviewed";
  query?: string;
}

export interface IntakeRepository {
  createDraftConsultation(input: CreateDraftInput): Promise<ConsultationRecord>;
  findDraftByTokenHash(tokenHash: string): Promise<ConsultationDetail | null>;
  findByIdForPatient(id: string, tokenHash: string): Promise<ConsultationDetail>;
  saveInitialTranscript(id: string, tokenHash: string, transcript: string): Promise<ConsultationDetail>;
  upsertAnswer(id: string, tokenHash: string, answer: UpsertAnswerInput): Promise<ConsultationDetail>;
  applyCorrection(id: string, tokenHash: string, correction: ApplyCorrectionInput): Promise<ConsultationDetail>;
  updateSummaryAndFlags(id: string, tokenHash: string, update: SummaryUpdateInput): Promise<ConsultationDetail>;
  confirmConsultation(id: string, tokenHash: string | null, idempotencyKey: string): Promise<ConfirmReceipt>;
  listConsultationsForDoctor(clinicId: string, filters?: DoctorQueueFilters): Promise<ConsultationRecord[]>;
  getConsultationDetailForDoctor(id: string, clinicId: string): Promise<ConsultationDetail | null>;
  cacheTranslatedSummary(id: string, lang: DoctorLanguage, summary: LocalizedSummary): Promise<void>;
  getDoctorProfile(userId: string): Promise<DoctorProfileRecord | null>;
  updateDoctorLanguage(userId: string, lang: DoctorLanguage): Promise<DoctorProfileRecord>;
  addDoctorNote(
    id: string,
    clinicId: string,
    doctorUserId: string,
    doctorName: string,
    noteText: string,
    markReviewed: boolean
  ): Promise<ConsultationDetail>;
  appendAuditLog(entry: Omit<AuditLogRecord, "id" | "created_at">): Promise<void>;
}

const DEMO_DOCTOR_ID = "00000000-0000-4000-8000-00000000d0c1";

export class InMemoryDemoRepository implements IntakeRepository {
  private consultations = new Map<string, ConsultationRecord>();
  private answers = new Map<string, ConsultationAnswerRecord[]>();
  private corrections = new Map<string, CorrectionRecord[]>();
  private notes = new Map<string, DoctorNoteRecord[]>();
  private doctors = new Map<string, DoctorProfileRecord>();
  public auditLogs: AuditLogRecord[] = [];

  constructor() {
    this.seedInitialDemoData();
  }

  private seedInitialDemoData(): void {
    const now = new Date(Date.now() - 15 * 60_000).toISOString();
    this.doctors.set(DEMO_DOCTOR_ID, {
      user_id: DEMO_DOCTOR_ID,
      clinic_id: "default-clinic",
      full_name: "Dr. Ananya Kulkarni (Demo)",
      preferred_language: "en",
      created_at: now,
    });

    const sampleId = "11111111-1111-4111-8111-111111111111";
    const summary = createEmptyStructuredSummary();
    summary.main_concern = {
      status: "reported",
      value: "Fever and throat pain",
      source_ref: "initial_transcript",
      source_quote: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
      uncertain: false,
      uncertainty_note: null,
    };
    summary.symptom_location = {
      status: "reported",
      value: "Throat",
      source_ref: "initial_transcript",
      source_quote: "घशात दुखत आहे",
      uncertain: false,
      uncertainty_note: null,
    };
    summary.duration = {
      status: "reported",
      value: "3 days",
      source_ref: "initial_transcript",
      source_quote: "तीन दिवसांपासून",
      uncertain: false,
      uncertainty_note: null,
    };
    summary.severity = {
      status: "reported",
      value: "Moderate, difficulty swallowing",
      source_ref: "question:severity",
      source_quote: "मध्यम त्रास आहे, गिळताना दुखतं.",
      uncertain: false,
      uncertainty_note: null,
    };
    summary.allergies = {
      status: "no",
      value: null,
      source_ref: "question:allergies",
      source_quote: "नाही, कोणतीही अॅलर्जी नाही.",
      uncertain: false,
      uncertainty_note: null,
    };
    summary.current_medications = {
      status: "unknown",
      value: null,
      source_ref: "question:current_medications",
      source_quote: "दुकानदाराने दिलेली एक गोळी घेतली, नाव माहित नाही.",
      uncertain: true,
      uncertainty_note: "Patient took an unnamed tablet from pharmacy.",
    };

    const sample: ConsultationRecord = {
      id: sampleId,
      consultation_code: "VD-DEMO01",
      clinic_id: "default-clinic",
      session_token_hash: "seeded-demo-hash",
      patient_language: "mr",
      consent_given: true,
      consent_timestamp: now,
      status: "submitted",
      original_transcript: "तीन दिवसांपासून ताप आणि गशात दुखत आहे.",
      edited_transcript: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
      english_translation: "I have had fever and throat pain for three days.",
      uncertain_segments: [
        {
          text: "दुकानदाराने दिलेली एक गोळी घेतली, नाव माहित नाही.",
          reason: "Medication name unknown to patient.",
          source: "question:current_medications",
        },
      ],
      emergency_flag_detected: false,
      structured_summary: summary,
      patient_summary: null,
      translated_summaries: {},
      idempotency_key: "demo-seed-key",
      patient_confirmed: true,
      patient_confirmed_at: now,
      reviewed_at: null,
      reviewed_by: null,
      created_at: now,
      updated_at: now,
    };

    this.consultations.set(sampleId, sample);
    this.answers.set(sampleId, [
      {
        id: randomUUID(),
        consultation_id: sampleId,
        question_id: "severity",
        question_text_patient_lang: "तुमच्या मते हा त्रास सौम्य, मध्यम की खूप तीव्र आहे?",
        question_text_en: "In your own words, does it feel mild, moderate, or severe right now?",
        answer_status: "reported",
        original_answer: "मध्यम त्रास आहे, गिळताना दुखतं.",
        edited_answer: "मध्यम त्रास आहे, गिळताना दुखतं.",
        english_translation: "Moderate discomfort, hurts while swallowing.",
        uncertain: false,
        uncertainty_reason: null,
        created_at: now,
        updated_at: now,
      },
      {
        id: randomUUID(),
        consultation_id: sampleId,
        question_id: "allergies",
        question_text_patient_lang: "तुम्हाला कोणत्याही औषधाची, अन्नाची किंवा इतर कशाची अॅलर्जी आहे का?",
        question_text_en: "Do you have any known allergies to medicines, foods, or anything else?",
        answer_status: "no",
        original_answer: "नाही, कोणतीही अॅलर्जी नाही.",
        edited_answer: "नाही, कोणतीही अॅलर्जी नाही.",
        english_translation: "No known allergies.",
        uncertain: false,
        uncertainty_reason: null,
        created_at: now,
        updated_at: now,
      },
    ]);
    this.corrections.set(sampleId, [
      {
        id: randomUUID(),
        consultation_id: sampleId,
        target_type: "transcript",
        target_key: "main_transcript",
        previous_text: "तीन दिवसांपासून ताप आणि गशात दुखत आहे.",
        new_text: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
        edit_source: "text",
        created_at: now,
      },
    ]);
    this.notes.set(sampleId, []);
  }

  private assembleDetail(c: ConsultationRecord): ConsultationDetail {
    return {
      ...c,
      answers: [...(this.answers.get(c.id) ?? [])],
      corrections: [...(this.corrections.get(c.id) ?? [])],
      doctor_notes: [...(this.notes.get(c.id) ?? [])],
    };
  }

  async createDraftConsultation(input: CreateDraftInput): Promise<ConsultationRecord> {
    if (!input.consentGiven) throw new ConsentRequiredError();
    const now = new Date().toISOString();
    const id = randomUUID();
    const record: ConsultationRecord = {
      id,
      consultation_code: createConsultationCode(),
      clinic_id: input.clinicId,
      session_token_hash: input.sessionTokenHash,
      patient_language: input.patientLanguage,
      consent_given: true,
      consent_timestamp: now,
      status: "draft",
      original_transcript: "",
      edited_transcript: "",
      english_translation: "",
      uncertain_segments: [],
      emergency_flag_detected: false,
      structured_summary: createEmptyStructuredSummary(),
      patient_summary: null,
      translated_summaries: {},
      idempotency_key: null,
      patient_confirmed: false,
      patient_confirmed_at: null,
      reviewed_at: null,
      reviewed_by: null,
      created_at: now,
      updated_at: now,
    };
    this.consultations.set(id, record);
    this.answers.set(id, []);
    this.corrections.set(id, []);
    this.notes.set(id, []);
    await this.appendAuditLog({
      consultation_id: id,
      actor_type: "patient",
      actor_id: record.consultation_code,
      action: "patient_consent_recorded",
      metadata: { patient_language: input.patientLanguage },
    });
    return { ...record };
  }

  async findDraftByTokenHash(tokenHash: string): Promise<ConsultationDetail | null> {
    for (const c of this.consultations.values()) {
      if (c.session_token_hash === tokenHash && c.status === "draft") {
        return this.assembleDetail(c);
      }
    }
    return null;
  }

  private getMutableDraft(id: string, tokenHash: string): ConsultationRecord {
    const c = this.consultations.get(id);
    if (!c) throw new NotFoundError();
    if (c.session_token_hash !== tokenHash) throw new SessionUnauthorizedError();
    if (c.status !== "draft") throw new ConsultationLockedError();
    return c;
  }

  async findByIdForPatient(id: string, tokenHash: string): Promise<ConsultationDetail> {
    const c = this.consultations.get(id);
    if (!c) throw new NotFoundError();
    if (c.session_token_hash !== tokenHash) throw new SessionUnauthorizedError();
    return this.assembleDetail(c);
  }

  async saveInitialTranscript(
    id: string,
    tokenHash: string,
    transcript: string
  ): Promise<ConsultationDetail> {
    const c = this.getMutableDraft(id, tokenHash);
    if (!c.original_transcript) {
      c.original_transcript = transcript;
    }
    c.edited_transcript = transcript;
    c.updated_at = new Date().toISOString();
    return this.assembleDetail(c);
  }

  async upsertAnswer(
    id: string,
    tokenHash: string,
    answer: UpsertAnswerInput
  ): Promise<ConsultationDetail> {
    const c = this.getMutableDraft(id, tokenHash);
    const list = this.answers.get(id) ?? [];
    const now = new Date().toISOString();
    const idx = list.findIndex((a) => a.question_id === answer.questionId);
    if (idx === -1) {
      list.push({
        id: randomUUID(),
        consultation_id: id,
        question_id: answer.questionId,
        question_text_patient_lang: answer.questionTextPatientLang,
        question_text_en: answer.questionTextEn,
        answer_status: answer.answerStatus,
        original_answer: answer.answerText,
        edited_answer: answer.answerText,
        english_translation: answer.englishTranslation,
        uncertain: answer.uncertain,
        uncertainty_reason: answer.uncertaintyReason,
        created_at: now,
        updated_at: now,
      });
    } else {
      const existing = list[idx];
      list[idx] = {
        ...existing,
        answer_status: answer.answerStatus,
        edited_answer: answer.answerText,
        english_translation: answer.englishTranslation,
        uncertain: answer.uncertain,
        uncertainty_reason: answer.uncertaintyReason,
        updated_at: now,
      };
    }
    this.answers.set(id, list);
    c.updated_at = now;
    return this.assembleDetail(c);
  }

  async applyCorrection(
    id: string,
    tokenHash: string,
    correction: ApplyCorrectionInput
  ): Promise<ConsultationDetail> {
    const c = this.getMutableDraft(id, tokenHash);
    const now = new Date().toISOString();
    const logs = this.corrections.get(id) ?? [];

    if (correction.targetType === "transcript") {
      const previous = c.edited_transcript;
      if (!c.original_transcript) {
        c.original_transcript = previous;
      }
      c.edited_transcript = correction.newText;
      logs.push({
        id: randomUUID(),
        consultation_id: id,
        target_type: "transcript",
        target_key: "main_transcript",
        previous_text: previous,
        new_text: correction.newText,
        edit_source: correction.editSource,
        created_at: now,
      });
    } else {
      const list = this.answers.get(id) ?? [];
      const idx = list.findIndex((a) => a.question_id === correction.targetKey);
      if (idx === -1) throw new NotFoundError("Answer to correct not found.");
      const previous = list[idx].edited_answer;
      list[idx] = {
        ...list[idx],
        edited_answer: correction.newText,
        answer_status: inferStatusFromAnswerText(correction.newText),
        updated_at: now,
      };
      this.answers.set(id, list);
      logs.push({
        id: randomUUID(),
        consultation_id: id,
        target_type: "answer",
        target_key: correction.targetKey,
        previous_text: previous,
        new_text: correction.newText,
        edit_source: correction.editSource,
        created_at: now,
      });
    }

    this.corrections.set(id, logs);
    c.updated_at = now;
    return this.assembleDetail(c);
  }

  async updateSummaryAndFlags(
    id: string,
    tokenHash: string,
    update: SummaryUpdateInput
  ): Promise<ConsultationDetail> {
    const c = this.getMutableDraft(id, tokenHash);
    c.english_translation = update.englishTranslation;
    c.uncertain_segments = update.uncertainSegments;
    c.emergency_flag_detected = update.emergencyFlagDetected;
    c.structured_summary = update.structuredSummary;
    if (update.patientSummary) {
      c.patient_summary = update.patientSummary;
    }
    c.updated_at = new Date().toISOString();
    return this.assembleDetail(c);
  }

  async confirmConsultation(
    id: string,
    tokenHash: string | null,
    idempotencyKey: string
  ): Promise<ConfirmReceipt> {
    const c = this.consultations.get(id);
    if (!c) throw new NotFoundError();

    if (c.status !== "draft" && c.idempotency_key === idempotencyKey) {
      return {
        consultationId: c.id,
        consultationCode: c.consultation_code,
        status: c.status,
        submittedAt: c.patient_confirmed_at ?? c.updated_at,
      };
    }

    if (!tokenHash || c.session_token_hash !== tokenHash) {
      throw new SessionUnauthorizedError();
    }
    if (c.status !== "draft") {
      throw new ConsultationLockedError();
    }

    const now = new Date().toISOString();
    c.status = "submitted";
    c.idempotency_key = idempotencyKey;
    c.patient_confirmed = true;
    c.patient_confirmed_at = now;
    c.updated_at = now;

    await this.appendAuditLog({
      consultation_id: id,
      actor_type: "patient",
      actor_id: c.consultation_code,
      action: "patient_confirmed_submission",
      metadata: { idempotency_key: idempotencyKey },
    });

    return {
      consultationId: c.id,
      consultationCode: c.consultation_code,
      status: c.status,
      submittedAt: now,
    };
  }

  async listConsultationsForDoctor(
    clinicId: string,
    filters?: DoctorQueueFilters
  ): Promise<ConsultationRecord[]> {
    const rows: ConsultationRecord[] = [];
    const q = filters?.query?.trim().toLowerCase();
    for (const c of this.consultations.values()) {
      if (c.clinic_id !== clinicId) continue;
      if (c.status === "draft") continue;
      if (filters?.status && filters.status !== "all" && c.status !== filters.status) continue;
      if (q) {
        const hay = `${c.consultation_code} ${c.english_translation} ${c.edited_transcript}`.toLowerCase();
        if (!hay.includes(q)) continue;
      }
      rows.push({ ...c });
    }
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  async getConsultationDetailForDoctor(
    id: string,
    clinicId: string
  ): Promise<ConsultationDetail | null> {
    const c = this.consultations.get(id);
    if (!c || c.clinic_id !== clinicId || c.status === "draft") return null;
    return this.assembleDetail(c);
  }

  async cacheTranslatedSummary(
    id: string,
    lang: DoctorLanguage,
    summary: LocalizedSummary
  ): Promise<void> {
    const c = this.consultations.get(id);
    if (!c) return;
    c.translated_summaries = { ...c.translated_summaries, [lang]: summary };
  }

  async getDoctorProfile(userId: string): Promise<DoctorProfileRecord | null> {
    return this.doctors.get(userId) ?? null;
  }

  async updateDoctorLanguage(userId: string, lang: DoctorLanguage): Promise<DoctorProfileRecord> {
    const doc = this.doctors.get(userId);
    if (!doc) throw new NotFoundError("Doctor profile not found.");
    doc.preferred_language = lang;
    return { ...doc };
  }

  async addDoctorNote(
    id: string,
    clinicId: string,
    doctorUserId: string,
    doctorName: string,
    noteText: string,
    markReviewed: boolean
  ): Promise<ConsultationDetail> {
    const c = this.consultations.get(id);
    if (!c || c.clinic_id !== clinicId || c.status === "draft") {
      throw new NotFoundError();
    }
    const now = new Date().toISOString();
    const list = this.notes.get(id) ?? [];
    list.push({
      id: randomUUID(),
      consultation_id: id,
      doctor_user_id: doctorUserId,
      doctor_name: doctorName,
      note_text: noteText,
      created_at: now,
    });
    this.notes.set(id, list);
    if (markReviewed) {
      c.status = "reviewed";
      c.reviewed_at = now;
      c.reviewed_by = doctorUserId;
    }
    c.updated_at = now;
    await this.appendAuditLog({
      consultation_id: id,
      actor_type: "doctor",
      actor_id: doctorUserId,
      action: markReviewed ? "doctor_note_and_reviewed" : "doctor_note_added",
      metadata: { markReviewed },
    });
    return this.assembleDetail(c);
  }

  async appendAuditLog(entry: Omit<AuditLogRecord, "id" | "created_at">): Promise<void> {
    this.auditLogs.push({
      id: randomUUID(),
      ...entry,
      created_at: new Date().toISOString(),
    });
  }
}

export class SupabaseIntakeRepository implements IntakeRepository {
  private db() {
    return createSupabaseServiceClient();
  }

  private async loadDetail(id: string): Promise<ConsultationDetail> {
    if (!UUID_REGEX.test(id)) throw new NotFoundError();
    const client = this.db();
    const { data: consultation, error } = await client
      .from("consultations")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !consultation) throw new NotFoundError();

    const [
      { data: answers, error: answersErr },
      { data: corrections, error: correctionsErr },
      { data: notes, error: notesErr },
    ] = await Promise.all([
      client
        .from("consultation_answers")
        .select("*")
        .eq("consultation_id", id)
        .order("created_at", { ascending: true }),
      client
        .from("correction_history")
        .select("*")
        .eq("consultation_id", id)
        .order("created_at", { ascending: true }),
      client
        .from("doctor_notes")
        .select("*, doctor_profiles(full_name)")
        .eq("consultation_id", id)
        .order("created_at", { ascending: true }),
    ]);

    if (answersErr || correctionsErr || notesErr) {
      throw new Error(
        `Failed loading consultation detail: ${answersErr?.message || correctionsErr?.message || notesErr?.message}`
      );
    }

    const mappedNotes: DoctorNoteRecord[] = (notes ?? []).map((n) => ({
      id: n.id,
      consultation_id: n.consultation_id,
      doctor_user_id: n.doctor_user_id,
      doctor_name: (n.doctor_profiles as { full_name?: string } | null)?.full_name ?? "Doctor",
      note_text: n.note_text,
      created_at: n.created_at,
    }));

    return {
      ...(consultation as ConsultationRecord),
      answers: (answers ?? []) as ConsultationAnswerRecord[],
      corrections: (corrections ?? []) as CorrectionRecord[],
      doctor_notes: mappedNotes,
    };
  }

  async createDraftConsultation(input: CreateDraftInput): Promise<ConsultationRecord> {
    if (!input.consentGiven) throw new ConsentRequiredError();
    const now = new Date().toISOString();
    const client = this.db();
    const { data, error } = await client
      .from("consultations")
      .insert({
        consultation_code: createConsultationCode(),
        clinic_id: input.clinicId,
        session_token_hash: input.sessionTokenHash,
        patient_language: input.patientLanguage,
        consent_given: true,
        consent_timestamp: now,
        status: "draft",
        structured_summary: createEmptyStructuredSummary(),
      })
      .select("*")
      .single();

    if (error || !data) throw new Error(`Failed creating draft consultation: ${error?.message}`);
    await this.appendAuditLog({
      consultation_id: data.id,
      actor_type: "patient",
      actor_id: data.consultation_code,
      action: "patient_consent_recorded",
      metadata: { patient_language: input.patientLanguage },
    });
    return data as ConsultationRecord;
  }

  async findDraftByTokenHash(tokenHash: string): Promise<ConsultationDetail | null> {
    const { data, error } = await this.db()
      .from("consultations")
      .select("id")
      .eq("session_token_hash", tokenHash)
      .eq("status", "draft")
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw new Error(`Failed querying active draft: ${error.message}`);
    if (!data?.id) return null;
    return this.loadDetail(data.id);
  }

  async findByIdForPatient(id: string, tokenHash: string): Promise<ConsultationDetail> {
    const detail = await this.loadDetail(id);
    if (detail.session_token_hash !== tokenHash) throw new SessionUnauthorizedError();
    return detail;
  }

  private async assertMutableDraft(id: string, tokenHash: string): Promise<ConsultationDetail> {
    const detail = await this.findByIdForPatient(id, tokenHash);
    if (detail.status !== "draft") throw new ConsultationLockedError();
    return detail;
  }

  async saveInitialTranscript(
    id: string,
    tokenHash: string,
    transcript: string
  ): Promise<ConsultationDetail> {
    const detail = await this.assertMutableDraft(id, tokenHash);
    const patch: Record<string, unknown> = {
      edited_transcript: transcript,
      updated_at: new Date().toISOString(),
    };
    if (!detail.original_transcript) {
      patch.original_transcript = transcript;
    }
    const { error } = await this.db().from("consultations").update(patch).eq("id", id);
    if (error) throw new Error(`Failed saving transcript: ${error.message}`);
    return this.loadDetail(id);
  }

  async upsertAnswer(
    id: string,
    tokenHash: string,
    answer: UpsertAnswerInput
  ): Promise<ConsultationDetail> {
    const detail = await this.assertMutableDraft(id, tokenHash);
    const existing = detail.answers.find((a) => a.question_id === answer.questionId);
    const now = new Date().toISOString();

    if (!existing) {
      const { error } = await this.db().from("consultation_answers").insert({
        consultation_id: id,
        question_id: answer.questionId,
        question_text_patient_lang: answer.questionTextPatientLang,
        question_text_en: answer.questionTextEn,
        answer_status: answer.answerStatus,
        original_answer: answer.answerText,
        edited_answer: answer.answerText,
        english_translation: answer.englishTranslation,
        uncertain: answer.uncertain,
        uncertainty_reason: answer.uncertaintyReason,
      });
      if (error) throw new Error(`Failed inserting answer: ${error.message}`);
    } else {
      const { error } = await this.db()
        .from("consultation_answers")
        .update({
          answer_status: answer.answerStatus,
          edited_answer: answer.answerText,
          english_translation: answer.englishTranslation,
          uncertain: answer.uncertain,
          uncertainty_reason: answer.uncertaintyReason,
          updated_at: now,
        })
        .eq("id", existing.id);
      if (error) throw new Error(`Failed updating answer: ${error.message}`);
    }
    return this.loadDetail(id);
  }

  async applyCorrection(
    id: string,
    tokenHash: string,
    correction: ApplyCorrectionInput
  ): Promise<ConsultationDetail> {
    const detail = await this.assertMutableDraft(id, tokenHash);
    const now = new Date().toISOString();
    const client = this.db();
    let previousText = "";

    if (correction.targetType === "transcript") {
      previousText = detail.edited_transcript;
      const patch: Record<string, unknown> = {
        edited_transcript: correction.newText,
        updated_at: now,
      };
      if (!detail.original_transcript) {
        patch.original_transcript = previousText;
      }
      const { error: updErr } = await client.from("consultations").update(patch).eq("id", id);
      if (updErr) throw new Error(`Failed updating corrected transcript: ${updErr.message}`);
    } else {
      const ans = detail.answers.find((a) => a.question_id === correction.targetKey);
      if (!ans) throw new NotFoundError("Answer to correct not found.");
      previousText = ans.edited_answer;
      const { error: ansErr } = await client
        .from("consultation_answers")
        .update({
          edited_answer: correction.newText,
          answer_status: inferStatusFromAnswerText(correction.newText),
          updated_at: now,
        })
        .eq("id", ans.id);
      if (ansErr) throw new Error(`Failed updating corrected answer: ${ansErr.message}`);
    }

    const { error: histErr } = await client.from("correction_history").insert({
      consultation_id: id,
      target_type: correction.targetType,
      target_key: correction.targetKey,
      previous_text: previousText,
      new_text: correction.newText,
      edit_source: correction.editSource,
    });
    if (histErr) throw new Error(`Failed recording correction history: ${histErr.message}`);

    return this.loadDetail(id);
  }

  async updateSummaryAndFlags(
    id: string,
    tokenHash: string,
    update: SummaryUpdateInput
  ): Promise<ConsultationDetail> {
    const detail = await this.assertMutableDraft(id, tokenHash);

    const { error } = await this.db()
      .from("consultations")
      .update({
        english_translation: update.englishTranslation,
        uncertain_segments: update.uncertainSegments,
        emergency_flag_detected: update.emergencyFlagDetected,
        structured_summary: update.structuredSummary,
        patient_summary: update.patientSummary ?? detail.patient_summary,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (error) throw new Error(`Failed updating summary: ${error.message}`);
    return this.loadDetail(id);
  }

  async confirmConsultation(
    id: string,
    tokenHash: string | null,
    idempotencyKey: string
  ): Promise<ConfirmReceipt> {
    if (!UUID_REGEX.test(id)) throw new NotFoundError();
    const client = this.db();
    const { data: existing, error: lookupErr } = await client
      .from("consultations")
      .select("id, consultation_code, status, session_token_hash, idempotency_key, patient_confirmed_at, updated_at")
      .eq("id", id)
      .maybeSingle();

    if (lookupErr) throw new Error(`Failed checking consultation: ${lookupErr.message}`);
    if (!existing) throw new NotFoundError();
    if (existing.status !== "draft" && existing.idempotency_key === idempotencyKey) {
      return {
        consultationId: existing.id,
        consultationCode: existing.consultation_code,
        status: existing.status,
        submittedAt: existing.patient_confirmed_at ?? existing.updated_at,
      };
    }

    if (!tokenHash || existing.session_token_hash !== tokenHash) {
      throw new SessionUnauthorizedError();
    }
    if (existing.status !== "draft") throw new ConsultationLockedError();

    const now = new Date().toISOString();
    const { data: updated, error } = await client
      .from("consultations")
      .update({
        status: "submitted",
        idempotency_key: idempotencyKey,
        patient_confirmed: true,
        patient_confirmed_at: now,
        updated_at: now,
      })
      .eq("id", id)
      .eq("status", "draft")
      .select("id, consultation_code, status, patient_confirmed_at")
      .maybeSingle();

    if (error) throw new Error(`Failed confirming consultation: ${error.message}`);
    if (!updated) {
      const { data: raceCheck, error: raceErr } = await client
        .from("consultations")
        .select("id, consultation_code, status, idempotency_key, patient_confirmed_at, updated_at")
        .eq("id", id)
        .single();
      if (raceErr) throw new Error(`Failed verifying confirmation state: ${raceErr.message}`);
      if (raceCheck?.idempotency_key === idempotencyKey) {
        return {
          consultationId: raceCheck.id,
          consultationCode: raceCheck.consultation_code,
          status: raceCheck.status,
          submittedAt: raceCheck.patient_confirmed_at ?? raceCheck.updated_at,
        };
      }
      throw new ConsultationLockedError();
    }

    await this.appendAuditLog({
      consultation_id: id,
      actor_type: "patient",
      actor_id: updated.consultation_code,
      action: "patient_confirmed_submission",
      metadata: { idempotency_key: idempotencyKey },
    });

    return {
      consultationId: updated.id,
      consultationCode: updated.consultation_code,
      status: updated.status,
      submittedAt: updated.patient_confirmed_at,
    };
  }

  async listConsultationsForDoctor(
    clinicId: string,
    filters?: DoctorQueueFilters
  ): Promise<ConsultationRecord[]> {
    let query = this.db()
      .from("consultations")
      .select("*")
      .eq("clinic_id", clinicId)
      .in("status", filters?.status && filters.status !== "all" ? [filters.status] : ["submitted", "reviewed"])
      .order("created_at", { ascending: false });

    if (filters?.query?.trim()) {
      const quoted = sanitizePostgrestIlikeTerm(filters.query);
      if (quoted !== `"%%"`) {
        query = query.or(
          `consultation_code.ilike.${quoted},english_translation.ilike.${quoted},edited_transcript.ilike.${quoted}`
        );
      }
    }

    const { data, error } = await query;
    if (error) throw new Error(`Failed listing consultations: ${error.message}`);
    return (data ?? []) as ConsultationRecord[];
  }

  async getConsultationDetailForDoctor(
    id: string,
    clinicId: string
  ): Promise<ConsultationDetail | null> {
    if (!UUID_REGEX.test(id)) return null;
    const { data, error } = await this.db()
      .from("consultations")
      .select("id, clinic_id, status")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(`Failed loading doctor consultation: ${error.message}`);
    if (!data || data.clinic_id !== clinicId || data.status === "draft") return null;
    return this.loadDetail(id);
  }

  async cacheTranslatedSummary(
    id: string,
    lang: DoctorLanguage,
    summary: LocalizedSummary
  ): Promise<void> {
    const client = this.db();
    const { data, error: readErr } = await client
      .from("consultations")
      .select("translated_summaries")
      .eq("id", id)
      .single();
    if (readErr) throw new Error(`Failed reading translated_summaries: ${readErr.message}`);
    const merged = { ...(data?.translated_summaries ?? {}), [lang]: summary };
    const { error: updErr } = await client
      .from("consultations")
      .update({ translated_summaries: merged })
      .eq("id", id);
    if (updErr) throw new Error(`Failed caching translated summary: ${updErr.message}`);
  }

  async getDoctorProfile(userId: string): Promise<DoctorProfileRecord | null> {
    const { data, error } = await this.db()
      .from("doctor_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw new Error(`Failed loading doctor profile: ${error.message}`);
    return (data as DoctorProfileRecord | null) ?? null;
  }

  async updateDoctorLanguage(userId: string, lang: DoctorLanguage): Promise<DoctorProfileRecord> {
    const { data, error } = await this.db()
      .from("doctor_profiles")
      .update({ preferred_language: lang })
      .eq("user_id", userId)
      .select("*")
      .single();
    if (error || !data) throw new NotFoundError("Doctor profile not found.");
    return data as DoctorProfileRecord;
  }

  async addDoctorNote(
    id: string,
    clinicId: string,
    doctorUserId: string,
    _doctorName: string,
    noteText: string,
    markReviewed: boolean
  ): Promise<ConsultationDetail> {
    const existing = await this.getConsultationDetailForDoctor(id, clinicId);
    if (!existing) throw new NotFoundError();

    const now = new Date().toISOString();
    const client = this.db();
    const { error } = await client.from("doctor_notes").insert({
      consultation_id: id,
      doctor_user_id: doctorUserId,
      note_text: noteText,
    });
    if (error) throw new Error(`Failed adding note: ${error.message}`);

    if (markReviewed) {
      const { error: reviewErr } = await client
        .from("consultations")
        .update({
          status: "reviewed",
          reviewed_at: now,
          reviewed_by: doctorUserId,
          updated_at: now,
        })
        .eq("id", id);
      if (reviewErr) throw new Error(`Failed marking consultation reviewed: ${reviewErr.message}`);
    }

    await this.appendAuditLog({
      consultation_id: id,
      actor_type: "doctor",
      actor_id: doctorUserId,
      action: markReviewed ? "doctor_note_and_reviewed" : "doctor_note_added",
      metadata: { markReviewed },
    });

    return this.loadDetail(id);
  }

  async appendAuditLog(entry: Omit<AuditLogRecord, "id" | "created_at">): Promise<void> {
    const { error } = await this.db().from("audit_logs").insert(entry);
    if (error) throw new Error(`Failed writing audit log: ${error.message}`);
  }
}

const globalStore = globalThis as unknown as {
  __vaanidocDemoRepo?: InMemoryDemoRepository;
};

export function getIntakeRepository(): IntakeRepository {
  if (getRuntimeMode().hasLiveSupabase) {
    return new SupabaseIntakeRepository();
  }
  if (!globalStore.__vaanidocDemoRepo) {
    globalStore.__vaanidocDemoRepo = new InMemoryDemoRepository();
  }
  return globalStore.__vaanidocDemoRepo;
}
