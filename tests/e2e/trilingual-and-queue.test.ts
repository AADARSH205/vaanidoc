import { beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import { POST as ttsPost } from "@/app/api/intake/tts/route";
import { POST as confirmPost } from "@/app/api/consultations/[id]/confirm/route";
import { POST as doctorLoginPost } from "@/app/api/doctor/login/route";
import { PATCH as doctorPrefPatch } from "@/app/api/doctor/preferences/route";
import { GET as doctorListGet } from "@/app/api/doctor/consultations/route";
import { getQueueCardNarrative } from "@/lib/ai/doctor-queue-translator";
import { InMemoryDemoRepository } from "@/lib/db/repository";
import { getDemoDoctorCredentials } from "@/lib/env";
import { getDoctorCopy } from "@/lib/i18n/doctor";
import { getPatientCopy } from "@/lib/i18n/patient";
import { resetRateLimiterForTests } from "@/lib/http/rate-limit";

function extractCookie(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("Trilingual intake (MR/HI/EN), follow-up TTS & Doctor queue localization", () => {
  beforeEach(() => {
    resetRateLimiterForTests();
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  it("exposes distinct localized copy for English, Hindi, and Marathi patients and doctors", () => {
    const pMr = getPatientCopy("mr");
    const pHi = getPatientCopy("hi");
    const pEn = getPatientCopy("en");
    expect(pEn.chooseLanguageTitle).not.toBe(pMr.chooseLanguageTitle);
    expect(pEn.listenQuestionButton.length).toBeGreaterThan(3);
    expect(pMr.listenQuestionButton.length).toBeGreaterThan(3);
    expect(pHi.listenQuestionButton.length).toBeGreaterThan(3);
    expect(pEn.samplePhrases.length).toBeGreaterThan(0);

    const dEn = getDoctorCopy("en");
    const dHi = getDoctorCopy("hi");
    const dMr = getDoctorCopy("mr");
    expect(new Set([dEn.queueTitle, dHi.queueTitle, dMr.queueTitle]).size).toBe(3);
    expect(dMr.langNames.en).toBe("इंग्रजी");
    expect(dHi.langNames.en).toBe("अंग्रेज़ी");
    expect(dEn.langNames.en).toBe("English");
  });

  it("supports complete English patient intake with follow-up question TTS readback and database confirmation", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "en", consentGiven: true }),
      })
    );
    expect(startRes.status).toBe(201);
    const cookie = extractCookie(startRes);
    const { consultationId, consultationCode } = (await startRes.json()) as {
      consultationId: string;
      consultationCode: string;
    };

    const analyzeRes = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "I have had a dull headache and mild nausea since yesterday evening.",
        }),
      })
    );
    expect(analyzeRes.status).toBe(200);
    const analyzeData = await analyzeRes.json();
    expect(analyzeData.detail.patient_language).toBe("en");
    expect(analyzeData.detail.original_transcript).toContain("dull headache");
    expect(analyzeData.nextQuestion).not.toBeNull();

    const ttsRes = await ttsPost(
      new NextRequest("http://localhost/api/intake/tts", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          questionId: analyzeData.nextQuestion.id,
        }),
      })
    );
    expect(ttsRes.status).toBe(200);
    expect(ttsRes.headers.get("content-type")).toContain("audio/wav");
    const wavBytes = new Uint8Array(await ttsRes.arrayBuffer());
    expect(wavBytes.byteLength).toBeGreaterThan(44);

    const confirmRes = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${consultationId}/confirm`, {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ idempotencyKey: "en-confirm-1" }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect(confirmRes.status).toBe(200);
    const confirmBody = await confirmRes.json();
    expect(confirmBody.consultationCode).toBe(consultationCode);
  });

  it("localizes queued consultation summaries in Marathi and Hindi immediately when doctor switches summary language", async () => {
    const creds = getDemoDoctorCredentials();
    const loginRes = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        body: JSON.stringify({ email: creds.email, password: creds.password }),
      })
    );
    expect(loginRes.status).toBe(200);
    const doctorCookie = extractCookie(loginRes);

    const initialListRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations?status=all", {
        headers: { cookie: doctorCookie },
      })
    );
    expect(initialListRes.status).toBe(200);
    const initialList = await initialListRes.json();
    expect(
      initialList.consultations.some((c: { consultation_code: string }) => c.consultation_code === "VD-EN3019")
    ).toBe(true);

    // Switch doctor Summary language to Marathi ("mr")
    const prefMrRes = await doctorPrefPatch(
      new NextRequest("http://localhost/api/doctor/preferences", {
        method: "PATCH",
        headers: { cookie: doctorCookie },
        body: JSON.stringify({ preferredLanguage: "mr" }),
      })
    );
    expect(prefMrRes.status).toBe(200);

    const mrQueueRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations?status=all", {
        headers: { cookie: doctorCookie },
      })
    );
    expect(mrQueueRes.status).toBe(200);
    const mrQueue = await mrQueueRes.json();
    expect(mrQueue.consultations.length).toBeGreaterThanOrEqual(6);

    for (const c of mrQueue.consultations) {
      expect(c.translated_summaries?.mr?.narrative).toBeTruthy();
      const cardText = getQueueCardNarrative(c, "mr");
      expect(cardText).toBe(c.translated_summaries.mr.narrative);
      expect(cardText).not.toBe(c.translated_summaries.en?.narrative);
    }

    // Switch doctor Summary language to Hindi ("hi")
    const prefHiRes = await doctorPrefPatch(
      new NextRequest("http://localhost/api/doctor/preferences", {
        method: "PATCH",
        headers: { cookie: doctorCookie },
        body: JSON.stringify({ preferredLanguage: "hi" }),
      })
    );
    expect(prefHiRes.status).toBe(200);

    const hiQueueRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations?status=all", {
        headers: { cookie: doctorCookie },
      })
    );
    expect(hiQueueRes.status).toBe(200);
    const hiQueue = await hiQueueRes.json();
    for (const c of hiQueue.consultations) {
      expect(c.translated_summaries?.hi?.narrative).toBeTruthy();
      expect(getQueueCardNarrative(c, "hi")).toBe(c.translated_summaries.hi.narrative);
    }
  });
});
