import { describe, expect, it, beforeEach } from "vitest";
import { hashSessionToken, generateRawToken, createConsultationCode } from "@/lib/auth/patient-session";
import { InMemoryDemoRepository, ConsultationLockedError, SessionUnauthorizedError } from "@/lib/db/repository";

describe("patient session & repository invariants", () => {
  let repo: InMemoryDemoRepository;

  beforeEach(() => {
    repo = new InMemoryDemoRepository();
  });

  it("hashes session tokens deterministically and issues VD-XXXXXX consultation codes", () => {
    const raw = generateRawToken();
    const h1 = hashSessionToken(raw);
    const h2 = hashSessionToken(raw);
    expect(raw.length).toBeGreaterThanOrEqual(32);
    expect(h1).toHaveLength(64);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);

    const code = createConsultationCode();
    expect(code).toMatch(/^VD-[A-Z0-9]{6}$/);
  });

  it("requires explicit consent before creating a draft consultation", async () => {
    const tokenHash = hashSessionToken(generateRawToken());
    await expect(
      repo.createDraftConsultation({
        clinicId: "default-clinic",
        patientLanguage: "mr",
        consentGiven: false,
        sessionTokenHash: tokenHash,
      })
    ).rejects.toThrow(/consent/i);

    const draft = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "mr",
      consentGiven: true,
      sessionTokenHash: tokenHash,
    });
    expect(draft.status).toBe("draft");
    expect(draft.consent_given).toBe(true);
    expect(draft.consultation_code).toMatch(/^VD-[A-Z0-9]{6}$/);
  });

  it("preserves original_transcript and original_answer verbatim when corrections are applied", async () => {
    const tokenHash = hashSessionToken(generateRawToken());
    const draft = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "mr",
      consentGiven: true,
      sessionTokenHash: tokenHash,
    });

    await repo.saveInitialTranscript(draft.id, tokenHash, "तीन दिवसांपासून ताप आणि डोकेदुखी आहे.");
    await repo.upsertAnswer(draft.id, tokenHash, {
      questionId: "duration",
      questionTextPatientLang: "हा त्रास कधीपासून सुरू झाला आहे?",
      questionTextEn: "When did this start?",
      answerStatus: "reported",
      answerText: "तीन दिवसांपासून",
      englishTranslation: "Since three days",
      uncertain: false,
      uncertaintyReason: null,
    });

    await repo.applyCorrection(draft.id, tokenHash, {
      targetType: "transcript",
      targetKey: "main_transcript",
      newText: "चार दिवसांपासून ताप आणि घशात दुखत आहे.",
      editSource: "text",
    });

    await repo.applyCorrection(draft.id, tokenHash, {
      targetType: "answer",
      targetKey: "duration",
      newText: "चार दिवसांपासून",
      editSource: "voice",
    });

    const detail = await repo.findByIdForPatient(draft.id, tokenHash);
    expect(detail.original_transcript).toBe("तीन दिवसांपासून ताप आणि डोकेदुखी आहे.");
    expect(detail.edited_transcript).toBe("चार दिवसांपासून ताप आणि घशात दुखत आहे.");
    expect(detail.answers[0]?.original_answer).toBe("तीन दिवसांपासून");
    expect(detail.answers[0]?.edited_answer).toBe("चार दिवसांपासून");
    expect(detail.corrections).toHaveLength(2);
    expect(detail.corrections[0]?.previous_text).toBe("तीन दिवसांपासून ताप आणि डोकेदुखी आहे.");
    expect(detail.corrections[1]?.edit_source).toBe("voice");

    // Doctors must NEVER see unconfirmed drafts in Demo Mode either
    expect(await repo.getConsultationDetailForDoctor(draft.id, "default-clinic")).toBeNull();
  });

  it("enforces idempotent confirmation and locks post-submit edits", async () => {
    const tokenHash = hashSessionToken(generateRawToken());
    const draft = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "hi",
      consentGiven: true,
      sessionTokenHash: tokenHash,
    });

    const first = await repo.confirmConsultation(draft.id, tokenHash, "idem-123");
    const second = await repo.confirmConsultation(draft.id, tokenHash, "idem-123");
    expect(first.consultationCode).toBe(draft.consultation_code);
    expect(second.consultationCode).toBe(first.consultationCode);
    expect(second.submittedAt).toBe(first.submittedAt);

    await expect(
      repo.applyCorrection(draft.id, tokenHash, {
        targetType: "transcript",
        targetKey: "main_transcript",
        newText: "tampered",
        editSource: "text",
      })
    ).rejects.toBeInstanceOf(ConsultationLockedError);
  });

  it("rejects patient access with a mismatched session token hash", async () => {
    const tokenHash = hashSessionToken(generateRawToken());
    const wrongHash = hashSessionToken(generateRawToken());
    const draft = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "mr",
      consentGiven: true,
      sessionTokenHash: tokenHash,
    });

    await expect(repo.findByIdForPatient(draft.id, wrongHash)).rejects.toBeInstanceOf(
      SessionUnauthorizedError
    );
  });
});
