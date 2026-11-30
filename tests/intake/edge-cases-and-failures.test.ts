import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as startPost } from "@/app/api/consultations/start/route";
import { POST as analyzePost } from "@/app/api/intake/analyze/route";
import {
  BrowserPcmRecorder,
  computeAcRmsEnergy,
  encodeWavFromInt16,
  isUtteranceTooQuietOrShort,
} from "@/lib/audio/pcm-recorder";
import { startLiveTranscribeSession } from "@/lib/audio/live-transcribe-client";
import { fetchWithTimeout, RequestTimeoutError } from "@/lib/http/fetch-with-timeout";
import { containsDiagnosticOrPrescriptiveLeak } from "@/lib/ai/schemas";
import { isSyntheticDemoCode } from "@/lib/db/demo-seed-data";
import { InMemoryDemoRepository } from "@/lib/db/repository";
import { resetRateLimiterForTests } from "@/lib/http/rate-limit";

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("Patient & system edge cases (permissions, noise, timeouts, network, safety)", () => {
  const origFetch = globalThis.fetch;
  const origNav = globalThis.navigator;

  beforeEach(() => {
    resetRateLimiterForTests();
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    Object.defineProperty(globalThis, "navigator", {
      value: origNav,
      configurable: true,
      writable: true,
    });
    vi.restoreAllMocks();
  });

  it("rejects steady flat DC-offset electrical hum / background buzz as non-speech while accepting vocal oscillation", () => {
    const flatHum = new Int16Array(16000).fill(700); // steady DC / fan bias above naive RMS 0.008
    expect(computeAcRmsEnergy(flatHum)).toBe(0);
    expect(isUtteranceTooQuietOrShort(flatHum, 16000)).toBe(true);

    const speechWave = new Int16Array(16000);
    for (let i = 0; i < speechWave.length; i++) {
      speechWave[i] = Math.round(Math.sin(i / 6) * 4000);
    }
    expect(isUtteranceTooQuietOrShort(speechWave, 16000)).toBe(false);
  });

  it("propagates NotAllowedError and NotSupportedError clearly when microphone access is denied or unavailable", async () => {
    Object.defineProperty(globalThis, "navigator", {
      value: {},
      configurable: true,
      writable: true,
    });
    const recUnsupported = new BrowserPcmRecorder();
    await expect(recUnsupported.start()).rejects.toMatchObject({ name: "NotSupportedError" });

    Object.defineProperty(globalThis, "navigator", {
      value: {
        mediaDevices: {
          getUserMedia: vi.fn().mockRejectedValue(new DOMException("Permission denied", "NotAllowedError")),
        },
      },
      configurable: true,
      writable: true,
    });
    const recDenied = new BrowserPcmRecorder();
    await expect(recDenied.start()).rejects.toMatchObject({ name: "NotAllowedError" });
  });

  it("rejects with RequestTimeoutError when an API call stalls past timeoutMs", async () => {
    globalThis.fetch = vi.fn(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
        })
    ) as unknown as typeof fetch;

    await expect(fetchWithTimeout("http://localhost/api/slow", { timeoutMs: 25 })).rejects.toBeInstanceOf(
      RequestTimeoutError
    );
  });

  it("surfaces transcription_failed cleanly when both live WS and fallback /api/intake/transcribe fail", async () => {
    globalThis.fetch = vi.fn(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.endsWith("/api/live/token")) {
        return new Response(
          JSON.stringify({ demoMode: true, token: null, model: "gemini-3.5-transcribe-live" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify({ error: "Upstream unavailable" }), { status: 503 });
    }) as unknown as typeof fetch;

    const handle = await startLiveTranscribeSession({
      language: "mr",
      onInterim: () => {},
      onFinalChunk: () => {},
    });

    const wav = encodeWavFromInt16(new Int16Array(16000).fill(3000), 16000);
    await expect(handle.finish(wav)).rejects.toThrow("transcription_failed");
  });

  it("preserves original_transcript and appends correction_history even when re-recorded via /api/intake/analyze", async () => {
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
        body: JSON.stringify({ consultationId, transcript: "दो दिन से बुखार है" }),
      })
    );

    const rerecordRes = await analyzePost(
      new NextRequest("http://localhost/api/intake/analyze", {
        method: "POST",
        headers: { cookie },
        body: JSON.stringify({ consultationId, transcript: "चार दिन से बुखार और खांसी है" }),
      })
    );
    const rerecordJson = await rerecordRes.json();
    expect(rerecordJson.detail.original_transcript).toBe("दो दिन से बुखार है");
    expect(rerecordJson.detail.edited_transcript).toBe("चार दिन से बुखार और खांसी है");
    expect(rerecordJson.detail.corrections).toHaveLength(1);
    expect(rerecordJson.detail.corrections[0].edit_source).toBe("voice");
  });

  it("flags Marathi/Hindi diagnostic or prescriptive leaks and identifies synthetic demo codes", () => {
    expect(containsDiagnosticOrPrescriptiveLeak("तुम्हाला डेंग्यू झाला आहे. औषध घ्या.")).toBe(true);
    expect(containsDiagnosticOrPrescriptiveLeak("आपको निमोनिया हुआ है और दवाई लें.")).toBe(true);
    expect(containsDiagnosticOrPrescriptiveLeak("तीन दिवसांपासून ताप आणि खोकला आहे.")).toBe(false);

    expect(isSyntheticDemoCode("VD-DEMO01")).toBe(true);
    expect(isSyntheticDemoCode("VD-HN2074")).toBe(true);
    expect(isSyntheticDemoCode("VD-REAL99")).toBe(false);
    expect(isSyntheticDemoCode("JDG-DEMO01")).toBe(true);
  });
});
