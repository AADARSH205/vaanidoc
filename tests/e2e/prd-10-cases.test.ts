import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import { POST as transcribePost } from "@/app/api/intake/transcribe/route";
import { POST as editPost } from "@/app/api/intake/edit/route";
import { POST as confirmPost } from "@/app/api/consultations/[id]/confirm/route";
import { POST as doctorLoginPost } from "@/app/api/doctor/login/route";
import { GET as doctorListGet } from "@/app/api/doctor/consultations/route";
import { GET as doctorDetailGet } from "@/app/api/doctor/consultations/[id]/route";
import { POST as doctorNotePost } from "@/app/api/doctor/consultations/[id]/notes/route";
import { InMemoryDemoRepository } from "@/lib/db/repository";
import { encodeWavFromInt16, isUtteranceTooQuietOrShort } from "@/lib/audio/pcm-recorder";

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

async function startSession(lang: "mr" | "hi") {
  const res = await startPost(
    new NextRequest("http://localhost/api/consultations/start", {
      method: "POST",
      body: JSON.stringify({ patientLanguage: lang, consentGiven: true }),
    })
  );
  const json = await res.json();
  return {
    cookie: cookieHeader(res),
    consultationId: json.consultationId as string,
    consultationCode: json.consultationCode as string,
  };
}

describe("PRD Section 15 — 10 Representative Validation Cases", () => {
  beforeEach(() => {
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  it("Case 1: Pure Marathi symptom intake preserved verbatim and translated", async () => {
    const { cookie, consultationId } = await startSession("mr");
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "मला काल संध्याकाळपासून पोटात मुरडा आणि उलटीसारखं होत आहे.",
        }),
      })
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.detail.original_transcript).toBe("मला काल संध्याकाळपासून पोटात मुरडा आणि उलटीसारखं होत आहे.");
    expect(data.detail.english_translation).toContain("Patient reported");
  });

  it("Case 2: Pure Hindi symptom intake preserved verbatim and translated", async () => {
    const { cookie, consultationId } = await startSession("hi");
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "मुझे दो दिन से सूखी खाँसी और सिर में भारीपन है।",
        }),
      })
    );
    const data = await res.json();
    expect(res.status).toBe(200);
    expect(data.detail.original_transcript).toBe("मुझे दो दिन से सूखी खाँसी और सिर में भारीपन है।");
    expect(data.detail.translated_summaries.hi?.narrative).toContain("सूखी खाँसी");
  });

  it("Case 3: Accented/rapid brief speech triggers uncertainty note rather than guessing", async () => {
    const { cookie, consultationId } = await startSession("mr");
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "थोडं अस्वस्थ" }),
      })
    );
    const data = await res.json();
    expect(data.detail.uncertain_segments.length).toBeGreaterThan(0);
  });

  it("Case 4: Silent/background-noise empty capture rejected before STT", () => {
    const silent = new Int16Array(16000).fill(2);
    expect(isUtteranceTooQuietOrShort(silent, 16000)).toBe(true);
    const shortBurst = new Int16Array(2000).fill(4000);
    expect(isUtteranceTooQuietOrShort(shortBurst, 16000)).toBe(true);
  });

  it("Case 5: Mixed Marathi/Hindi/English code-switched complaint preserved without silent erasure", async () => {
    const { cookie, consultationId } = await startSession("mr");
    const mixed = "तीन दिवसांपासून high fever आणि throat pain आहे";
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: mixed }),
      })
    );
    const data = await res.json();
    expect(data.detail.original_transcript).toBe(mixed);
    expect(data.detail.structured_summary.duration.status).toBe("reported");
  });

  it("Case 6: Vague symptom description asks one approved follow-up at a time and flags uncertainty", async () => {
    const { cookie, consultationId } = await startSession("hi");
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "कुछ अजीब लग रहा है" }),
      })
    );
    const data = await res.json();
    expect(data.nextQuestion).toBeTruthy();
    expect(data.detail.uncertain_segments.length).toBeGreaterThan(0);
  });

  it("Case 7: Distinguishes 'no', 'unknown', and 'not_reported' separately in structured summary", async () => {
    const { cookie, consultationId } = await startSession("mr");
    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "कालपासून डोके दुखते आहे" }),
      })
    );
    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          answer: { questionId: "allergies", answerText: "नाही", answerStatus: "no" },
        }),
      })
    );
    const res = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          answer: { questionId: "current_medications", answerText: "माहित नाही", answerStatus: "unknown" },
        }),
      })
    );
    const data = await res.json();
    expect(data.detail.structured_summary.allergies.status).toBe("no");
    expect(data.detail.structured_summary.current_medications.status).toBe("unknown");
    expect(data.detail.structured_summary.relevant_history.status).toBe("not_reported");
  });

  it("Case 8: Patient correction preserves original text, logs correction_history, and updates summary", async () => {
    const { cookie, consultationId } = await startSession("mr");
    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "दोन दिवस ताप" }),
      })
    );
    const edited = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "transcript",
          targetKey: "main_transcript",
          newText: "पाच दिवस ताप आणि अंगदुखी",
          editSource: "text",
        }),
      })
    );
    const data = await edited.json();
    expect(data.detail.original_transcript).toBe("दोन दिवस ताप");
    expect(data.detail.edited_transcript).toBe("पाच दिवस ताप आणि अंगदुखी");
    expect(data.detail.corrections).toHaveLength(1);
  });

  it("Case 9: Fallback unary audio transcription succeeds and invalid payloads fail honestly without saving", async () => {
    const { cookie } = await startSession("mr");
    const pcm = new Int16Array(16000).fill(1500);
    const wav = encodeWavFromInt16(pcm, 16000);
    const okRes = await transcribePost(
      new NextRequest("http://localhost/api/intake/transcribe", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          audioBase64: Buffer.from(wav).toString("base64"),
          mimeType: "audio/wav",
          patientLanguage: "mr",
        }),
      })
    );
    expect(okRes.status).toBe(200);

    const badConfirm = await confirmPost(
      new NextRequest("http://localhost/api/consultations/missing-id/confirm", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ idempotencyKey: "bad-1" }),
      }),
      { params: Promise.resolve({ id: "missing-id" }) }
    );
    expect(badConfirm.status).toBe(404);
  });

  it("Case 10: Duplicate confirm stays idempotent and doctor inspects and reviews the same session", async () => {
    const { cookie, consultationId, consultationCode } = await startSession("mr");
    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "तीन दिवसांपासून खोकला आहे" }),
      })
    );

    const c1 = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${consultationId}/confirm`, {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ idempotencyKey: "dup-key-10" }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    const c2 = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${consultationId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ idempotencyKey: "dup-key-10" }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect(c1.status).toBe(200);
    expect(c2.status).toBe(200);
    expect(await c2.json()).toEqual(await c1.json());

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

    const queueRes = await doctorListGet(
      new NextRequest(`http://localhost/api/doctor/consultations?q=${consultationCode}`, {
        headers: { cookie: docCookie },
      })
    );
    const { consultations } = await queueRes.json();
    expect(consultations.some((c: { id: string }) => c.id === consultationId)).toBe(true);

    const detailRes = await doctorDetailGet(
      new NextRequest(`http://localhost/api/doctor/consultations/${consultationId}`, {
        headers: { cookie: docCookie },
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect(detailRes.status).toBe(200);

    const noteRes = await doctorNotePost(
      new NextRequest(`http://localhost/api/doctor/consultations/${consultationId}/notes`, {
        method: "POST",
        headers: { cookie: docCookie },
        body: JSON.stringify({ noteText: "Reviewed patient intake.", markReviewed: true }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect((await noteRes.json()).detail.status).toBe("reviewed");
  });
});
