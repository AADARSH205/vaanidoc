import { describe, expect, it, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import { POST as editPost } from "@/app/api/intake/edit/route";
import { POST as ttsPost } from "@/app/api/intake/tts/route";
import { POST as confirmPost } from "@/app/api/consultations/[id]/confirm/route";
import { InMemoryDemoRepository } from "@/lib/db/repository";

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("verification edits, TTS read-back, and idempotent confirmation", () => {
  beforeEach(() => {
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  it("edits transcript & answers while preserving original_*, appends correction_history, updates mr summary, and clears emergency flag", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);
    const { consultationId } = await startRes.json();

    const firstAnalyze = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "तीन दिवसांपासून छातीत खूप दुखत आहे आणि ताप आहे.",
        }),
      })
    );
    const firstJson = await firstAnalyze.json();
    expect(firstJson.detail.emergency_flag_detected).toBe(true);

    const ansTurn = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          answer: {
            questionId: "duration",
            answerText: "दोन दिवसांपासून",
            answerStatus: "reported",
          },
        }),
      })
    );
    expect(ansTurn.status).toBe(200);

    const editTranscriptRes = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "transcript",
          targetKey: "main_transcript",
          newText: "तीन दिवसांपासून घशात दुखत आहे आणि ताप आहे.",
          editSource: "text",
        }),
      })
    );
    expect(editTranscriptRes.status).toBe(200);
    const edited = await editTranscriptRes.json();
    expect(edited.detail.original_transcript).toBe("तीन दिवसांपासून छातीत खूप दुखत आहे आणि ताप आहे.");
    expect(edited.detail.edited_transcript).toBe("तीन दिवसांपासून घशात दुखत आहे आणि ताप आहे.");
    expect(edited.detail.emergency_flag_detected).toBe(false);
    expect(edited.detail.patient_summary?.narrative).toContain("घशात");

    const editAnswerRes = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "answer",
          targetKey: "duration",
          newText: "तीन दिवसांपासून",
          editSource: "voice",
        }),
      })
    );
    const editedAnswerJson = await editAnswerRes.json();
    expect(editedAnswerJson.detail.corrections).toHaveLength(2);
    expect(editedAnswerJson.detail.answers[0].original_answer).toBe("दोन दिवसांपासून");
    expect(editedAnswerJson.detail.answers[0].edited_answer).toBe("तीन दिवसांपासून");

    // Step 5 edit changing a reported answer to "No" / "Unknown" must update answer_status & structured_summary.status
    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          answer: {
            questionId: "allergies",
            answerText: "पेनिसिलिनची अॅलर्जी आहे",
            answerStatus: "reported",
          },
        }),
      })
    );

    const editToNo = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "answer",
          targetKey: "allergies",
          newText: "नाही",
          editSource: "text",
        }),
      })
    );
    const editToNoJson = await editToNo.json();
    const allergyAns = editToNoJson.detail.answers.find(
      (a: { question_id: string }) => a.question_id === "allergies"
    );
    expect(allergyAns.answer_status).toBe("no");
    expect(editToNoJson.detail.structured_summary.allergies.status).toBe("no");
    expect(editToNoJson.detail.structured_summary.allergies.value).toBeNull();
  });

  it("synthesizes audio/wav read-back for an active draft session", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "hi", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);
    const { consultationId } = await startRes.json();

    await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          transcript: "मुझे तीन दिन से बुखार है।",
        }),
      })
    );

    const ttsRes = await ttsPost(
      new NextRequest("http://localhost/api/intake/tts", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId }),
      })
    );
    expect(ttsRes.status).toBe(200);
    expect(ttsRes.headers.get("content-type")).toBe("audio/wav");
    const buf = new Uint8Array(await ttsRes.arrayBuffer());
    expect(String.fromCharCode(...buf.slice(0, 4))).toBe("RIFF");
  });

  it("confirms submission, clears draft cookie, and guarantees idempotency while blocking post-submit edits", async () => {
    const startRes = await startPost(
      new NextRequest("http://localhost/api/consultations/start", {
        method: "POST",
        body: JSON.stringify({ patientLanguage: "mr", consentGiven: true }),
      })
    );
    const cookie = cookieHeader(startRes);
    const { consultationId, consultationCode } = await startRes.json();

    const confirm1 = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${consultationId}/confirm`, {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ idempotencyKey: "same-key-1" }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect(confirm1.status).toBe(200);
    const body1 = await confirm1.json();
    expect(body1.consultationCode).toBe(consultationCode);
    expect(body1.status).toBe("submitted");
    expect(confirm1.headers.get("set-cookie")).toContain("Max-Age=0");

    // Retry without cookie using the same idempotencyKey still returns the exact same 200 receipt
    const confirm2 = await confirmPost(
      new NextRequest(`http://localhost/api/consultations/${consultationId}/confirm`, {
        method: "POST",
        body: JSON.stringify({ idempotencyKey: "same-key-1" }),
      }),
      { params: Promise.resolve({ id: consultationId }) }
    );
    expect(confirm2.status).toBe(200);
    expect(await confirm2.json()).toEqual(body1);

    // Subsequent edit must fail with 409
    const postSubmitEdit = await editPost(
      new NextRequest("http://localhost/api/intake/edit", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({
          consultationId,
          targetType: "transcript",
          targetKey: "main_transcript",
          newText: "should fail",
          editSource: "text",
        }),
      })
    );
    expect(postSubmitEdit.status).toBe(409);
  });
});
