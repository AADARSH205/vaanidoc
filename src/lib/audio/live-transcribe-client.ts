"use client";

import { AudioTranscriptionConfigMode, GoogleGenAI, Modality, type Session } from "@google/genai";
import type { PatientLanguage } from "@/lib/clinical/types";
import { int16ToBase64, uint8ToBase64 } from "@/lib/audio/pcm-recorder";
import { fetchWithTimeout } from "@/lib/http/fetch-with-timeout";

export interface LiveTranscribeHandle {
  sendPcmChunk(pcm: Int16Array): void;
  finish(wavBytes: Uint8Array): Promise<string>;
  cancel(): void;
}

const LIVE_CONNECT_TIMEOUT_MS = 6000;
const FALLBACK_STT_TIMEOUT_MS = 35000;

export async function startLiveTranscribeSession(opts: {
  language: PatientLanguage;
  onInterim: (text: string) => void;
  onFinalChunk: (text: string) => void;
}): Promise<LiveTranscribeHandle> {
  // Token minting must never abort a recording. If it fails (flaky clinic Wi-Fi,
  // rate limit, missing key) we record anyway and transcribe the full WAV through
  // /api/intake/transcribe when the patient stops.
  let tokenPayload: { demoMode: boolean; token: string | null; model: string } = {
    demoMode: true,
    token: null,
    model: "gemini-3.5-transcribe-live",
  };
  try {
    const tokenRes = await fetchWithTimeout("/api/live/token", {
      method: "POST",
      timeoutMs: 10000,
    });
    if (tokenRes.ok) {
      tokenPayload = (await tokenRes.json()) as typeof tokenPayload;
    }
  } catch {
    // Fall through to the server-side transcription fallback below.
  }

  let collectedFinal = "";
  let liveFailed = false;
  let clientClosed = false;
  let session: Session | null = null;

  if (!tokenPayload.demoMode && tokenPayload.token) {
    try {
      const ai = new GoogleGenAI({
        apiKey: tokenPayload.token,
        httpOptions: { apiVersion: "v1alpha" },
      });

      const langCode =
        opts.language === "mr" ? "mr-IN" : opts.language === "hi" ? "hi-IN" : "en-IN";
      const connectPromise = ai.live.connect({
        model: tokenPayload.model || "gemini-3.5-transcribe-live",
        config: {
          responseModalities: [Modality.TEXT],
          inputAudioTranscription: {
            languageCodes: [langCode],
            mode: AudioTranscriptionConfigMode.VERBATIM,
          },
        },
        callbacks: {
          onmessage: (msg) => {
            const sc = msg.serverContent;
            if (sc?.interimInputTranscription?.text) {
              opts.onInterim(sc.interimInputTranscription.text);
            }
            if (sc?.inputTranscription?.text) {
              collectedFinal = `${collectedFinal} ${sc.inputTranscription.text}`.trim();
              opts.onFinalChunk(collectedFinal);
            }
            if (sc?.modelTurn?.parts) {
              for (const part of sc.modelTurn.parts) {
                if (part.text) {
                  collectedFinal = `${collectedFinal} ${part.text}`.trim();
                  opts.onFinalChunk(collectedFinal);
                }
              }
            }
          },
          onerror: () => {
            liveFailed = true;
          },
          onclose: () => {
            if (!clientClosed) {
              liveFailed = true;
            }
          },
        },
      });

      session = await Promise.race([
        connectPromise,
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("live_connect_timeout")), LIVE_CONNECT_TIMEOUT_MS)
        ),
      ]);
    } catch {
      liveFailed = true;
      session = null;
    }
  }

  return {
    sendPcmChunk(pcm: Int16Array) {
      if (!session || liveFailed) return;
      try {
        session.sendRealtimeInput({
          audio: {
            data: int16ToBase64(pcm),
            mimeType: "audio/pcm;rate=16000",
          },
        });
      } catch {
        liveFailed = true;
      }
    },

    async finish(wavBytes: Uint8Array): Promise<string> {
      if (session && !liveFailed) {
        try {
          session.sendRealtimeInput({ audioStreamEnd: true });
          await new Promise((r) => setTimeout(r, 450));
          clientClosed = true;
          session.close();
          if (!liveFailed && collectedFinal.trim()) {
            return collectedFinal.trim();
          }
        } catch {
          liveFailed = true;
        }
      }

      const fallbackRes = await fetchWithTimeout("/api/intake/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        timeoutMs: FALLBACK_STT_TIMEOUT_MS,
        body: JSON.stringify({
          audioBase64: uint8ToBase64(wavBytes),
          mimeType: "audio/wav",
          patientLanguage: opts.language,
        }),
      });
      if (!fallbackRes.ok) {
        throw new Error("transcription_failed");
      }
      const data = (await fallbackRes.json()) as { transcript: string };
      return data.transcript.trim();
    },

    cancel() {
      clientClosed = true;
      try {
        session?.close();
      } catch {
        // Ignore close errors
      }
    },
  };
}
