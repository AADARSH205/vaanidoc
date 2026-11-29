"use client";

import { AudioTranscriptionConfigMode, GoogleGenAI, Modality, type Session } from "@google/genai";
import type { PatientLanguage } from "@/lib/clinical/types";
import { int16ToBase64, uint8ToBase64 } from "@/lib/audio/pcm-recorder";

export interface LiveTranscribeHandle {
  sendPcmChunk(pcm: Int16Array): void;
  finish(wavBytes: Uint8Array): Promise<string>;
  cancel(): void;
}

export async function startLiveTranscribeSession(opts: {
  language: PatientLanguage;
  onInterim: (text: string) => void;
  onFinalChunk: (text: string) => void;
}): Promise<LiveTranscribeHandle> {
  const tokenRes = await fetch("/api/live/token", { method: "POST" });
  if (!tokenRes.ok) {
    throw new Error("Could not acquire live transcription token.");
  }

  const tokenPayload = (await tokenRes.json()) as {
    demoMode: boolean;
    token: string | null;
    model: string;
  };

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

      const langCode = opts.language === "mr" ? "mr-IN" : "hi-IN";
      session = await ai.live.connect({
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

      const fallbackRes = await fetch("/api/intake/transcribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audioBase64: uint8ToBase64(wavBytes),
          mimeType: "audio/wav",
          patientLanguage: opts.language,
        }),
      });
      if (!fallbackRes.ok) {
        throw new Error("Voice transcription failed. Please retry or type below.");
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
