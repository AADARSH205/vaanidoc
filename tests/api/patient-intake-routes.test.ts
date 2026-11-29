import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { GET as currentGet } from "@/app/api/consultations/current/route";
import { POST as resetPost } from "@/app/api/consultations/reset/route";
import { POST as liveTokenPost } from "@/app/api/live/token/route";
import { POST as transcribePost } from "@/app/api/intake/transcribe/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import { getIntakeRepository, InMemoryDemoRepository } from "@/lib/db/repository";

function extractCookieHeader(setCookie: string | null): string {
  if (!setCookie) return "";
  return setCookie.split(";")[0];
}

describe("patient intake API routes", () => {
  beforeEach(() => {
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  it("rejects start without explicit consent (400) and issues HttpOnly session cookie when consented (201)", async () => {
    const badReq = new NextRequest("http://localhost/api/consultations/start", {
      method: "POST",
      body: JSON.stringify({ patientLanguage: "mr", consentGiven: false }),
    });
    const badRes = await startPost(badReq);
    expect(badRes.status).toBe(400);

    const req = new NextRequest("http://localhost/api/consultations/start", {
      method: "POST",
      body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
    });
    const res = await startPost(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.consultationCode).toMatch(/^VD-[A-Z0-9]{6}$/);
    expect(body.consentTimestamp).toBeTruthy();
    const setCookie = res.headers.get("set-cookie");
    expect(setCookie).toContain("vaanidoc_session=");
    expect(setCookie?.toLowerCase()).toContain("httponly");
  });

  it("hydrates active draft on GET /current and returns null without a session cookie", async () => {
    const emptyRes = await currentGet(new NextRequest("http://localhost/api/consultations/current"));
    expect(emptyRes.status).toBe(200);
    expect(await emptyRes.json()).toEqual({ activeDraft: null, isDemoMode: true });

    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "hi", consentGiven: true }),
      })
    );
    const cookie = extractCookieHeader(startRes.headers.get("set-cookie"));
    const hydrated = await currentGet(
      new NextRequest("http://localhost/api/consultations/current", {
        headers: { cookie },
      })
    );
    const hydratedJson = await hydrated.json();
    expect(hydratedJson.activeDraft?.patient_language).toBe("hi");
  });

  it("clears session cookie on POST /reset", async () => {
    const res = await resetPost();
    expect(res.status).toBe(200);
    const setCookie = res.headers.get("set-cookie");
    expect(setCookie).toContain("vaanidoc_session=;");
    expect(setCookie).toContain("Max-Age=0");
  });

  it("blocks /api/live/token without valid draft cookie (401) and mints token marker when valid", async () => {
    const unauth = await liveTokenPost(new NextRequest("http://localhost/api/live/token", { method: "POST" }));
    expect(unauth.status).toBe(401);

    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = extractCookieHeader(startRes.headers.get("set-cookie"));
    const authRes = await liveTokenPost(
      new NextRequest("http://localhost/api/live/token", {
        method: "POST",
        headers: { cookie },
      })
    );
    expect(authRes.status).toBe(200);
    const json = await authRes.json();
    expect(json.model).toBe("gemini-3.5-transcribe-live");
    expect(json.demoMode).toBe(true);
  });

  it("rejects empty fallback audio (400) and transcribes valid WAV fallback audio", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = extractCookieHeader(startRes.headers.get("set-cookie"));

    const emptyRes = await transcribePost(
      new NextRequest("http://localhost/api/intake/transcribe", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ audioBase64: "", mimeType: "audio/wav", patientLanguage: "mr" }),
      })
    );
    expect(emptyRes.status).toBe(400);

    const validRes = await transcribePost(
      new NextRequest("http://localhost/api/intake/transcribe", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          audioBase64: Buffer.from("RIFF0000WAVEfmt ").toString("base64"),
          mimeType: "audio/wav",
          patientLanguage: "mr",
        }),
      })
    );
    expect(validRes.status).toBe(200);
    const json = await validRes.json();
    expect(json.transcript.length).toBeGreaterThan(5);
  });

  it("persists initial transcript + follow-up answers on /analyze and rejects locked consultations (409)", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = extractCookieHeader(startRes.headers.get("set-cookie"));
    const { consultationId } = await startRes.json();

    const turn1 = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "तीन दिवसांपासून ताप आणि घशात दुखत आहे.",
        }),
      })
    );
    expect(turn1.status).toBe(200);
    const turn1Body = await turn1.json();
    expect(turn1Body.nextQuestion?.id).toBeTruthy();
    expect(turn1Body.detail.original_transcript).toBe("तीन दिवसांपासून ताप आणि घशात दुखत आहे.");

    const turn2 = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          answer: {
            questionId: turn1Body.nextQuestion.id,
            answerText: "नाही",
            answerStatus: "no",
          },
        }),
      })
    );
    expect(turn2.status).toBe(200);
    const turn2Body = await turn2.json();
    expect(turn2Body.detail.answers).toHaveLength(1);

    // Confirm directly in repo and check 409 lock on subsequent /analyze
    const repo = getIntakeRepository();
    const rawToken = cookie.replace("vaanidoc_session=", "");
    const { hashSessionToken } = await import("@/lib/auth/patient-session");
    await repo.confirmConsultation(consultationId, hashSessionToken(rawToken), "lock-check-1");

    const lockedRes = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "after submit",
        }),
      })
    );
    expect(lockedRes.status).toBe(409);
  });
});
