import { describe, expect, it, afterEach } from "vitest";
import {
  normalizeStructuredSummary,
  sanitizeAnalysisResult,
  containsDiagnosticOrPrescriptiveLeak,
} from "@/lib/ai/schemas";
import { analyzeIntakeTurn, synthesizeSummarySpeech } from "@/lib/ai/gemini-intake";

describe("Gemini AI safety guardrails & Demo analyzer", () => {
  const origEnv = { ...process.env };
  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("normalizes tri-state fields: nulls value when status !== reported and backfills missing topics", () => {
    const normalized = normalizeStructuredSummary({
      main_concern: {
        status: "reported",
        value: "Fever",
        source_ref: "initial_transcript",
        source_quote: "ताप आहे",
        uncertain: false,
        uncertainty_note: null,
      },
      allergies: {
        status: "no",
        value: "Should be cleared",
        source_ref: "question:allergies",
        source_quote: "नाही",
        uncertain: false,
        uncertainty_note: null,
      },
      current_medications: {
        status: "unknown",
        value: "Unknown pill",
        source_ref: "question:current_medications",
        source_quote: "माहित नाही",
        uncertain: true,
        uncertainty_note: "Patient unsure",
      },
    });

    expect(normalized.main_concern.value).toBe("Fever");
    expect(normalized.allergies.status).toBe("no");
    expect(normalized.allergies.value).toBeNull();
    expect(normalized.current_medications.status).toBe("unknown");
    expect(normalized.current_medications.value).toBeNull();
    expect(normalized.relevant_history).toEqual({
      status: "not_reported",
      value: null,
      source_ref: null,
      source_quote: null,
      uncertain: false,
      uncertainty_note: null,
    });
  });

  it("rejects invented question IDs, already-answered questions, and diagnostic/prescriptive text", () => {
    expect(containsDiagnosticOrPrescriptiveLeak("You are diagnosed with viral pharyngitis. Take paracetamol.")).toBe(true);
    expect(containsDiagnosticOrPrescriptiveLeak("Patient reports 3 days of fever and throat pain.")).toBe(false);

    const sanitized = sanitizeAnalysisResult(
      {
        english_translation: "Patient reports fever. Diagnosed with malaria; prescribe chloroquine.",
        patient_language_summary: "तुम्हाला तीन दिवसांपासून ताप आहे.",
        uncertain_segments: [],
        emergency_red_flag: false,
        structured_fields: {
          main_concern: {
            status: "reported",
            value: "Fever",
            source_ref: "initial_transcript",
            source_quote: "ताप",
            uncertain: false,
            uncertainty_note: null,
          },
        },
        next_question_id: "invented_billing_question" as never,
      },
      ["main_concern"],
      "mr"
    );

    expect(sanitized.nextQuestionId).not.toBe("invented_billing_question");
    expect(sanitized.nextQuestionId).not.toBe("main_concern");
    expect(sanitized.englishTranslation.toLowerCase()).not.toContain("prescribe");
    expect(sanitized.englishTranslation.toLowerCase()).not.toContain("diagnosed with");
  });

  it("never asks a follow-up about a topic already reported, denied, or unknown", () => {
    const sanitized = sanitizeAnalysisResult(
      {
        english_translation: "Three days of fever with cough.",
        patient_language_summary: "तीन दिवसांपासून ताप आणि खोकला आहे.",
        uncertain_segments: [],
        emergency_red_flag: false,
        structured_fields: {
          main_concern: {
            status: "reported",
            value: "Fever",
            source_ref: "initial_transcript",
            source_quote: "ताप",
            uncertain: false,
            uncertainty_note: null,
          },
          associated_symptoms: {
            status: "reported",
            value: "Cough",
            source_ref: "initial_transcript",
            source_quote: "खोकला",
            uncertain: false,
            uncertainty_note: null,
          },
          allergies: {
            status: "no",
            value: null,
            source_ref: "question:allergies",
            source_quote: "नाही",
            uncertain: false,
            uncertainty_note: null,
          },
        },
        next_question_id: "associated_symptoms",
      },
      [],
      "mr"
    );

    expect(sanitized.nextQuestionId).not.toBe("associated_symptoms");
    expect(sanitized.nextQuestionId).not.toBe("allergies");
    expect(sanitized.nextQuestionId).toBe("symptom_location");
  });

  it("handles code-switched Marathi/Hindi/English, tri-state answers, and clears emergency flag on correction", async () => {
    delete process.env.GEMINI_API_KEY;

    const first = await analyzeIntakeTurn({
      patientLanguage: "mr",
      transcript: "तीन दिवसांपासून high fever आणि छातीत खूप दुखत आहे",
      answers: [],
    });

    expect(first.emergencyRedFlag).toBe(true);
    expect(first.structuredSummary.duration.status).toBe("reported");
    expect(first.nextQuestionId).toBeTruthy();

    // Edit out the mis-transcribed chest-pain trigger and verify clearing + no/unknown handling
    const second = await analyzeIntakeTurn({
      patientLanguage: "mr",
      transcript: "तीन दिवसांपासून high fever आणि घशात दुखत आहे",
      answers: [
        {
          questionId: "allergies",
          answerText: "नाही, अॅलर्जी नाही",
          answerStatus: "no",
        },
        {
          questionId: "current_medications",
          answerText: "माहित नाही",
          answerStatus: "unknown",
        },
      ],
    });

    expect(second.emergencyRedFlag).toBe(false);
    expect(second.structuredSummary.allergies.status).toBe("no");
    expect(second.structuredSummary.current_medications.status).toBe("unknown");
    expect(second.structuredSummary.relevant_history.status).toBe("not_reported");
    expect(second.localizedPatientSummary.narrative.length).toBeGreaterThan(10);
  });

  it("returns a valid RIFF WAV buffer for patient summary read-back in Demo Mode", async () => {
    delete process.env.GEMINI_API_KEY;
    const { wavBuffer, mimeType } = await synthesizeSummarySpeech(
      "तुम्हाला तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
      "mr"
    );
    expect(mimeType).toBe("audio/wav");
    expect(wavBuffer.byteLength).toBeGreaterThan(44);
    expect(String.fromCharCode(...wavBuffer.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wavBuffer.slice(8, 12))).toBe("WAVE");
  });
});
