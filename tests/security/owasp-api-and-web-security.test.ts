import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { GET as currentGet } from "@/app/api/consultations/current/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import { POST as editPost } from "@/app/api/intake/edit/route";
import { POST as transcribePost } from "@/app/api/intake/transcribe/route";
import { POST as confirmPost } from "@/app/api/consultations/[id]/confirm/route";
import { POST as doctorLoginPost } from "@/app/api/doctor/login/route";
import { GET as doctorListGet } from "@/app/api/doctor/consultations/route";
import { GET as doctorDetailGet } from "@/app/api/doctor/consultations/[id]/route";
import { InMemoryDemoRepository } from "@/lib/db/repository";
import { resetRateLimiterForTests } from "@/lib/http/rate-limit";
import { createHmac } from "node:crypto";
import nextConfig from "../../next.config";
import DoctorLoginPage from "@/app/doctor/login/page";
import IntakePage from "@/app/intake/page";
import { sanitizeAnalysisResult } from "@/lib/ai/schemas";

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("OWASP API Top 10 & Web App Security Test Suite", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    resetRateLimiterForTests();
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  afterEach(() => {
    resetRateLimiterForTests();
    process.env = { ...origEnv };
  });

  it("API1: blocks cross-clinic injection on /start and cross-session BOLA/IDOR on draft mutations", async () => {
    const clinicInject = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({
          patientLanguage: "mr",
          consentGiven: true,
          clinicId: "unauthorized-clinic-99",
        }),
      })
    );
    expect(clinicInject.status).toBe(400);

    const sA = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const sB = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "hi", consentGiven: true }),
      })
    );
    const cookieA = cookieHeader(sA);
    const { consultationId: idB } = await sB.json();

    const idorAnalyze = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie: cookieA },
        body: JSON.stringify({ consultationId: idB, transcript: "tamper attempt" }),
      })
    );
    expect(idorAnalyze.status).toBe(401);

    const idorConfirm = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${idB}/confirm`, {
        method: "POST",
        headers: { cookie: cookieA },
        body: JSON.stringify({ idempotencyKey: "idor-confirm-123" }),
      }),
      { params: Promise.resolve({ id: idB }) }
    );
    expect(idorConfirm.status).toBe(401);

    // Patient session cookie must never grant doctor portal access
    const docEscape = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations", {
        headers: { cookie: cookieA },
      })
    );
    expect(docEscape.status).toBe(401);
  });

  it("API2: rejects forged doctor cookies signed with legacy static fallback secret & hides demo password in Live Mode", async () => {
    const forgedId = "00000000-0000-4000-8000-00000000d0c1";
    const legacySig = createHmac("sha256", "vaanidoc-local-demo-doctor-secret")
      .update(forgedId)
      .digest("hex");

    const forgedRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations", {
        headers: { cookie: `vaanidoc_demo_doctor=${forgedId}.${legacySig}` },
      })
    );
    expect(forgedRes.status).toBe(401);

    // Simulate Live Mode env and check Server Component props of DoctorLoginPage
    process.env.GEMINI_API_KEY = "live-key";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";

    const element = DoctorLoginPage();
    expect(element.props.isDemoMode).toBe(false);
    expect(element.props.demoEmail).toBeUndefined();
    expect(element.props.demoPassword).toBeUndefined();
  });

  it("API3: strips session_token_hash and idempotency_key from patient and doctor API payloads", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);
    const { consultationId } = await startRes.json();

    const currentRes = await currentGet(
      new NextRequest("http://localhost/api/consultations/current", {
        headers: { cookie },
      })
    );
    const currentBody = await currentRes.json();
    expect(currentBody.activeDraft).not.toHaveProperty("session_token_hash");
    expect(currentBody.activeDraft).not.toHaveProperty("idempotency_key");

    const analyzeRes = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "तीन दिवसांपासून ताप आहे." }),
      })
    );
    const analyzeBody = await analyzeRes.json();
    expect(analyzeBody.detail).not.toHaveProperty("session_token_hash");
    expect(analyzeBody.detail).not.toHaveProperty("idempotency_key");

    const loginRes = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        body: JSON.stringify({
          email: "doctor@vaanidoc.local",
          password: "vaanidoc-demo-pass",
        }),
      })
    );
    const docCookie = cookieHeader(loginRes);

    const listRes = await doctorListGet(
      new NextRequest("http://localhost/api/doctor/consultations", {
        headers: { cookie: docCookie },
      })
    );
    const listBody = await listRes.json();
    expect(listBody.consultations.length).toBeGreaterThanOrEqual(5);
    for (const c of listBody.consultations) {
      expect(c).not.toHaveProperty("session_token_hash");
      expect(c).not.toHaveProperty("idempotency_key");
    }

    const detailRes = await doctorDetailGet(
      new NextRequest("http://localhost/api/doctor/consultations/11111111-1111-4111-8111-111111111111", {
        headers: { cookie: docCookie },
      }),
      { params: Promise.resolve({ id: "11111111-1111-4111-8111-111111111111" }) }
    );
    const detailBody = await detailRes.json();
    expect(detailBody.detail).not.toHaveProperty("session_token_hash");
    expect(detailBody.detail).not.toHaveProperty("idempotency_key");
  });

  it("API4: validates audio MIME/base64 payloads and rate-limits login brute-force attempts (429)", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);

    const badMime = await transcribePost(
      new NextRequest("http://localhost/api/intake/transcribe", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          audioBase64: Buffer.from("RIFF0000WAVEfmt ").toString("base64"),
          mimeType: "text/html",
          patientLanguage: "mr",
        }),
      })
    );
    expect(badMime.status).toBe(400);

    const badBase64 = await transcribePost(
      new NextRequest("http://localhost/api/intake/transcribe", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          audioBase64: "<script>alert(1)</script>",
          mimeType: "audio/wav",
          patientLanguage: "mr",
        }),
      })
    );
    expect(badBase64.status).toBe(400);

    for (let i = 0; i < 15; i++) {
      const attempt = await doctorLoginPost(
        new NextRequest("http://localhost/api/doctor/login", {
          method: "POST",
          headers: { "x-forwarded-for": "203.0.113.77" },
          body: JSON.stringify({
            email: "doctor@vaanidoc.local",
            password: `wrong-pass-${i}`,
          }),
        })
      );
      expect(attempt.status).toBe(401);
    }

    const throttled = await doctorLoginPost(
      new NextRequest("http://localhost/api/doctor/login", {
        method: "POST",
        headers: { "x-forwarded-for": "203.0.113.77" },
        body: JSON.stringify({
          email: "doctor@vaanidoc.local",
          password: "vaanidoc-demo-pass",
        }),
      })
    );
    expect(throttled.status).toBe(429);
    expect(throttled.headers.get("Retry-After")).toBeTruthy();
  });

  it("API8 & Web: rejects malformed JSON with 400, blocks invalid edit targetKey, validates receipt code & sets security headers", async () => {
    const badJsonStart = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: "{bad json",
      })
    );
    expect(badJsonStart.status).toBe(400);

    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "hi", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);
    const { consultationId } = await startRes.json();

    const invalidTarget = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "answer",
          targetKey: "__proto__",
          newText: "updated",
          editSource: "text",
        }),
      })
    );
    expect(invalidTarget.status).toBe(400);

    // Prompt injection / diagnostic leak test
    const stripped = sanitizeAnalysisResult(
      {
        english_translation: "You are diagnosed with dengue. Prescribe doxycycline.",
        patient_language_summary: "बुखार है.",
        uncertain_segments: [],
        emergency_red_flag: false,
        structured_fields: {},
        next_question_id: null,
      },
      [],
      "hi"
    );
    expect(stripped.englishTranslation.toLowerCase()).not.toContain("dengue");
    expect(stripped.englishTranslation.toLowerCase()).not.toContain("prescribe");

    // Receipt query parameter spoofing guard on /intake
    const spoofedIntake = await IntakePage({
      searchParams: Promise.resolve({ submitted: "<script>alert(1)</script>" }),
    });
    expect(spoofedIntake.props.initialSubmittedCode).toBeNull();

    const validIntake = await IntakePage({
      searchParams: Promise.resolve({ submitted: "VD-A4K92P" }),
    });
    expect(validIntake.props.initialSubmittedCode).toBe("VD-A4K92P");

    // Verify Next.js HTTP security headers configuration
    const headerRules = await nextConfig.headers?.();
    expect(headerRules && headerRules.length).toBeGreaterThan(0);
    const headerMap = new Map(headerRules![0].headers.map((h) => [h.key, h.value]));
    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(headerMap.get("Permissions-Policy")).toContain("microphone=(self)");
  });
});
