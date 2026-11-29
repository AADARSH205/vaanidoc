import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as doctorLoginPost } from "@/app/api/doctor/login/route";
import { GET as doctorListGet } from "@/app/api/doctor/consultations/route";
import { GET as doctorDetailGet } from "@/app/api/doctor/consultations/[id]/route";
import { POST as doctorNotePost } from "@/app/api/doctor/consultations/[id]/notes/route";
import { PATCH as doctorPrefsPatch } from "@/app/api/doctor/preferences/route";
import { getIntakeRepository, InMemoryDemoRepository } from "@/lib/db/repository";
import { generateRawToken, hashSessionToken } from "@/lib/auth/patient-session";

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("doctor portal API routes", () => {
  beforeEach(() => {
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  it("blocks unauthenticated access to /api/doctor/consultations with 401", async () => {
    const res = await doctorListGet(new NextRequest("http://localhost/api/doctor/consultations"));
    expect(res.status).toBe(401);
  });

  it("returns clinic consultations ordered chronologically (even with emergency flag) and hides other clinics (404)", async () => {
    const loginRes = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        body: JSON.stringify({
          email: "doctor@vaanidoc.local",
          password: "vaanidoc-demo-pass",
        }),
      })
    );
    expect(loginRes.status).toBe(200);
    const cookie = cookieHeader(loginRes);

    const repo = getIntakeRepository();
    // Create an older consultation with emergencyFlagDetected=true and a newer normal one
    const tok1 = hashSessionToken(generateRawToken());
    const c1 = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "mr",
      consentGiven: true,
      sessionTokenHash: tok1,
    });
    await repo.saveInitialTranscript(c1.id, tok1, "छातीत दुखत आहे");
    await repo.updateSummaryAndFlags(c1.id, tok1, {
      englishTranslation: "Chest pain",
      uncertainSegments: [],
      emergencyFlagDetected: true,
      structuredSummary: c1.structured_summary,
    });
    await repo.confirmConsultation(c1.id, tok1, "k-emerg-1");

    // Small delay so timestamps stay strictly ordered
    await new Promise((r) => setTimeout(r, 10));

    const tok2 = hashSessionToken(generateRawToken());
    const c2 = await repo.createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "hi",
      consentGiven: true,
      sessionTokenHash: tok2,
    });
    await repo.saveInitialTranscript(c2.id, tok2, "हल्का बुखार");
    await repo.confirmConsultation(c2.id, tok2, "k-norm-2");

    // Different clinic record must not be visible
    const tokOther = hashSessionToken(generateRawToken());
    const cOther = await repo.createDraftConsultation({
      clinicId: "other-clinic",
      patientLanguage: "hi",
      consentGiven: true,
      sessionTokenHash: tokOther,
    });
    await repo.confirmConsultation(cOther.id, tokOther, "k-other-3");

    const listRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations", {
        headers: { cookie },
      })
    );
    expect(listRes.status).toBe(200);
    const { consultations } = await listRes.json();
    // Chronological order: c2 (newest) before c1 (older emergency) — NO autonomous triage reordering
    expect(consultations[0].id).toBe(c2.id);
    expect(consultations[1].id).toBe(c1.id);
    expect(consultations.some((c: { id: string }) => c.id === cOther.id)).toBe(false);

    const crossClinicDetail = await doctorDetailGet(
      new NextRequest(`http://localhost/api/doctor/consultations/${cOther.id}`, {
        headers: { cookie },
      }),
      { params: Promise.resolve({ id: cOther.id }) }
    );
    expect(crossClinicDetail.status).toBe(404);
  });

  it("updates doctor preferred language, caches translated summary on read, and records audit log", async () => {
    const loginRes = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        body: JSON.stringify({
          email: "doctor@vaanidoc.local",
          password: "vaanidoc-demo-pass",
        }),
      })
    );
    const cookie = cookieHeader(loginRes);

    const prefRes = await doctorPrefsPatch(
      new NextRequest("http://localhost/api/doctor/preferences", {
        method: "PATCH",
        headers: { cookie },
        body: JSON.stringify({ preferredLanguage: "hi" }),
      })
    );
    expect(prefRes.status).toBe(200);
    expect((await prefRes.json()).profile.preferred_language).toBe("hi");

    const sampleId = "11111111-1111-4111-8111-111111111111";
    const detailRes = await doctorDetailGet(
      new NextRequest(`http://localhost/api/doctor/consultations/${sampleId}`, {
        headers: { cookie },
      }),
      { params: Promise.resolve({ id: sampleId }) }
    );
    expect(detailRes.status).toBe(200);
    const body = await detailRes.json();
    expect(body.preferredSummary.language).toBe("hi");
    expect(body.detail.translated_summaries.hi).toBeTruthy();

    const demoRepo = getIntakeRepository() as InMemoryDemoRepository;
    expect(demoRepo.auditLogs.some((l) => l.action === "doctor_viewed_consultation")).toBe(true);

    // Same-language doctor (Marathi doctor reading Marathi patient consultation) must NOT reuse patient confirmation cache
    const marathiPrefRes = await doctorPrefsPatch(
      new NextRequest("http://localhost/api/doctor/preferences", {
        method: "PATCH",
        headers: { cookie },
        body: JSON.stringify({ preferredLanguage: "mr" }),
      })
    );
    expect(marathiPrefRes.status).toBe(200);

    const mrDetailRes = await doctorDetailGet(
      new NextRequest(`http://localhost/api/doctor/consultations/${sampleId}`, {
        headers: { cookie },
      }),
      { params: Promise.resolve({ id: sampleId }) }
    );
    const mrBody = await mrDetailRes.json();
    expect(mrBody.preferredSummary.language).toBe("mr");
    expect(mrBody.detail.translated_summaries.mr).toBeTruthy();

    // Also verify a freshly submitted Marathi consultation keeps patient_summary separate from translated_summaries
    const tok = hashSessionToken(generateRawToken());
    const fresh = await getIntakeRepository().createDraftConsultation({
      clinicId: "default-clinic",
      patientLanguage: "mr",
      consentGiven: true,
      sessionTokenHash: tok,
    });
    await getIntakeRepository().saveInitialTranscript(fresh.id, tok, "तीन दिवसांपासून ताप आहे");
    const { recomputeAndPersistIntake } = await import("@/lib/ai/intake-coordinator");
    const savedDraft = await getIntakeRepository().findByIdForPatient(fresh.id, tok);
    await recomputeAndPersistIntake(getIntakeRepository(), savedDraft, tok);
    await getIntakeRepository().confirmConsultation(fresh.id, tok, "k-sep-1");

    const preDoctorRead = await getIntakeRepository().getConsultationDetailForDoctor(fresh.id, "default-clinic");
    expect(preDoctorRead?.patient_summary?.language).toBe("mr");
    expect(preDoctorRead?.translated_summaries.mr).toBeUndefined();

    const freshDocRead = await doctorDetailGet(
      new NextRequest(`http://localhost/api/doctor/consultations/${fresh.id}`, {
        headers: { cookie },
      }),
      { params: Promise.resolve({ id: fresh.id }) }
    );
    const freshDocJson = await freshDocRead.json();
    expect(freshDocJson.detail.translated_summaries.mr).toBeTruthy();
  });

  it("adds independent clinical notes and marks consultation reviewed without altering patient words", async () => {
    const loginRes = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        body: JSON.stringify({
          email: "doctor@vaanidoc.local",
          password: "vaanidoc-demo-pass",
        }),
      })
    );
    const cookie = cookieHeader(loginRes);
    const sampleId = "11111111-1111-4111-8111-111111111111";

    const noteRes = await doctorNotePost(
      new NextRequest(`http://localhost/api/doctor/consultations/${sampleId}/notes`, {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          noteText: "Examined oropharynx; mild erythema. Advised hydration.",
          markReviewed: true,
        }),
      }),
      { params: Promise.resolve({ id: sampleId }) }
    );
    expect(noteRes.status).toBe(200);
    const json = await noteRes.json();
    expect(json.detail.status).toBe("reviewed");
    expect(json.detail.doctor_notes).toHaveLength(1);
    expect(json.detail.doctor_notes[0].note_text).toContain("mild erythema");
    expect(json.detail.original_transcript).toBe("तीन दिवसांपासून ताप आणि गशात दुखत आहे.");
  });
});
