import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { AudioTranscriptionConfigMode, Modality } from "@google/genai";

const createTokenMock = vi.fn();
const generateContentMock = vi.fn();

vi.mock("@google/genai", async () => {
  const actual = await vi.importActual<typeof import("@google/genai")>("@google/genai");
  return {
    ...actual,
    GoogleGenAI: vi.fn().mockImplementation(() => ({
      authTokens: { create: createTokenMock },
      models: { generateContent: generateContentMock },
    })),
  };
});

import { mintLiveTranscribeToken, synthesizeSummarySpeech, analyzeIntakeTurn } from "@/lib/ai/gemini-intake";

describe("Gemini Live token constraints, TTS PCM wrapping & localized patient summary", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("mints ephemeral token with unlocked config constraints for gemini-3.5-transcribe-live", async () => {
    process.env.GEMINI_API_KEY = "live-test-key";
    createTokenMock.mockResolvedValue({ name: "auth_tokens/test-123" });

    const res = await mintLiveTranscribeToken("mr");
    expect(res.token).toBe("auth_tokens/test-123");
    expect(createTokenMock).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          lockAdditionalFields: [],
          liveConnectConstraints: expect.objectContaining({
            model: "gemini-3.5-transcribe-live",
            config: expect.objectContaining({
              responseModalities: [Modality.TEXT],
              inputAudioTranscription: {
                languageCodes: ["mr-IN"],
                mode: AudioTranscriptionConfigMode.VERBATIM,
              },
            }),
          }),
        }),
      })
    );
  });

  it("wraps headerless raw PCM from gemini-3.8-flash-tts into a 44-byte RIFF WAV header", async () => {
    process.env.GEMINI_API_KEY = "live-test-key";
    const rawPcm = Buffer.from(new Int16Array([100, -100, 200, -200]).buffer);
    generateContentMock.mockResolvedValue({
      candidates: [
        {
          content: {
            parts: [{ inlineData: { mimeType: "audio/L16;rate=24000", data: rawPcm.toString("base64") } }],
          },
        },
      ],
    });

    const { wavBuffer, mimeType } = await synthesizeSummarySpeech("ताप आहे", "mr");
    const { GoogleGenAI } = await import("@google/genai");
    expect(GoogleGenAI).toHaveBeenCalledWith(
      expect.objectContaining({
        httpOptions: { apiVersion: "v1beta" },
      })
    );
    expect(generateContentMock).toHaveBeenCalledWith(
      expect.objectContaining({
        contents: "ताप आहे",
      })
    );
    expect(mimeType).toBe("audio/wav");
    expect(wavBuffer.byteLength).toBe(44 + rawPcm.byteLength);
    expect(String.fromCharCode(...wavBuffer.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wavBuffer.slice(8, 12))).toBe("WAVE");
  });

  it("keeps patient confirmation summary fields localized in Marathi/Hindi without English placeholder strings", async () => {
    delete process.env.GEMINI_API_KEY;
    const analysis = await analyzeIntakeTurn({
      patientLanguage: "mr",
      transcript: "तीन दिवसांपासून घशात दुखत आहे",
      answers: [],
    });

    const durValue = analysis.localizedPatientSummary.fields.duration.value ?? "";
    const locValue = analysis.localizedPatientSummary.fields.symptom_location.value ?? "";
    expect(durValue).not.toContain("Patient mentioned");
    expect(locValue).not.toContain("Location mentioned");
  });
});
