import { describe, expect, it, afterEach } from "vitest";
import { getRuntimeMode } from "@/lib/env";
import { APPROVED_QUESTION_IDS, QUESTION_BANK, getQuestionById } from "@/lib/clinical/question-bank";
import { getPatientCopy } from "@/lib/i18n/patient";

describe("runtime mode & question bank", () => {
  const origEnv = { ...process.env };
  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("detects Demo Mode when Gemini or Supabase keys are missing", () => {
    delete process.env.GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    expect(getRuntimeMode()).toEqual({ hasLiveGemini: false, hasLiveSupabase: false, isDemoMode: true });
  });

  it("detects Live Mode only when Gemini and Supabase keys are present", () => {
    process.env.GEMINI_API_KEY = "test-key";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
    expect(getRuntimeMode()).toEqual({ hasLiveGemini: true, hasLiveSupabase: true, isDemoMode: false });
  });

  it("exposes exactly the 8 clinician-approved topics with mr, hi, and en text", () => {
    expect(APPROVED_QUESTION_IDS).toEqual([
      "main_concern",
      "symptom_location",
      "duration",
      "severity",
      "associated_symptoms",
      "current_medications",
      "allergies",
      "relevant_history",
    ]);
    for (const id of APPROVED_QUESTION_IDS) {
      const q = getQuestionById(id);
      expect(q?.prompts.mr.length).toBeGreaterThan(5);
      expect(q?.prompts.hi.length).toBeGreaterThan(5);
      expect(q?.prompts.en.length).toBeGreaterThan(5);
    }
    expect(Object.keys(QUESTION_BANK)).toHaveLength(8);
  });

  it("provides localized patient UI copy for Marathi and Hindi", () => {
    expect(getPatientCopy("mr").consentButton).not.toBe(getPatientCopy("hi").consentButton);
    expect(getPatientCopy("mr").emergencyTitle.length).toBeGreaterThan(5);
    expect(getPatientCopy("hi").emergencyTitle.length).toBeGreaterThan(5);
  });
});
