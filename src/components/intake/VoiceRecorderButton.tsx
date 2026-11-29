"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, RotateCcw, Square, X } from "lucide-react";
import type { PatientLanguage } from "@/lib/clinical/types";
import type { PatientCopy } from "@/lib/i18n/patient";
import { BrowserPcmRecorder } from "@/lib/audio/pcm-recorder";
import { startLiveTranscribeSession, type LiveTranscribeHandle } from "@/lib/audio/live-transcribe-client";

interface VoiceRecorderButtonProps {
  language: PatientLanguage;
  copy: PatientCopy;
  onTranscriptReady: (transcript: string) => void;
  disabled?: boolean;
}

type MicPhase = "ready" | "listening" | "processing" | "error";

export function VoiceRecorderButton({
  language,
  copy,
  onTranscriptReady,
  disabled,
}: VoiceRecorderButtonProps) {
  const [phase, setPhase] = useState<MicPhase>("ready");
  const [interimText, setInterimText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [typedText, setTypedText] = useState("");

  const recorderRef = useRef<BrowserPcmRecorder | null>(null);
  const liveRef = useRef<LiveTranscribeHandle | null>(null);
  const livePromiseRef = useRef<Promise<LiveTranscribeHandle> | null>(null);

  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      liveRef.current?.cancel();
      recorderRef.current = null;
      liveRef.current = null;
    };
  }, []);

  async function handleStart() {
    setErrorMsg(null);
    setInterimText("");
    setPhase("listening");

    // Capture mic & create AudioContext inside direct click gesture (Safari iOS requirement + avoids wasting Live tokens on mic denial)
    const pendingChunks: Int16Array[] = [];
    const recorder = new BrowserPcmRecorder();
    recorderRef.current = recorder;

    try {
      await recorder.start((pcmChunk) => {
        if (liveRef.current) {
          liveRef.current.sendPcmChunk(pcmChunk);
        } else {
          pendingChunks.push(pcmChunk);
        }
      });

      const livePromise = startLiveTranscribeSession({
        language,
        onInterim: (t) => setInterimText(t),
        onFinalChunk: (t) => setInterimText(t),
      });
      livePromiseRef.current = livePromise;
      const liveHandle = await livePromise;

      // Guard if user already cancelled/stopped while token/WS was connecting
      if (recorderRef.current !== recorder) {
        liveHandle.cancel();
        return;
      }

      liveRef.current = liveHandle;
      for (const chunk of pendingChunks) {
        liveHandle.sendPcmChunk(chunk);
      }
      pendingChunks.length = 0;
    } catch (err) {
      recorderRef.current?.cancel();
      liveRef.current?.cancel();
      recorderRef.current = null;
      liveRef.current = null;
      livePromiseRef.current = null;
      const isDenied =
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError");
      setErrorMsg(isDenied ? copy.micPermissionDenied : copy.genericError);
      setPhase("error");
    }
  }

  async function handleStop() {
    if (!recorderRef.current) return;
    setPhase("processing");
    const result = recorderRef.current.stop();
    recorderRef.current = null;

    let liveHandle = liveRef.current;
    if (!liveHandle && livePromiseRef.current) {
      try {
        liveHandle = await livePromiseRef.current;
      } catch {
        liveHandle = null;
      }
    }
    livePromiseRef.current = null;

    if (result.isTooQuietOrShort) {
      liveHandle?.cancel();
      liveRef.current = null;
      setErrorMsg(copy.micTooShort);
      setPhase("error");
      return;
    }

    try {
      const text = liveHandle
        ? await liveHandle.finish(result.wavBytes)
        : "";
      liveRef.current = null;
      if (!text.trim()) {
        setErrorMsg(copy.micTooShort);
        setPhase("error");
        return;
      }
      setPhase("ready");
      setInterimText("");
      onTranscriptReady(text.trim());
    } catch {
      liveRef.current = null;
      setErrorMsg(copy.genericError);
      setPhase("error");
    }
  }

  function handleCancel() {
    recorderRef.current?.cancel();
    liveRef.current?.cancel();
    recorderRef.current = null;
    liveRef.current = null;
    livePromiseRef.current = null;
    setInterimText("");
    setErrorMsg(null);
    setPhase("ready");
  }

  function handleTypedSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!typedText.trim() || disabled || phase === "processing") return;
    const clean = typedText.trim();
    setTypedText("");
    onTranscriptReady(clean);
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-6 text-center">
        <div className="text-sm font-semibold tracking-wide text-[var(--brand-primary)]">
          {phase === "ready" && copy.micReady}
          {phase === "listening" && copy.micListening}
          {phase === "processing" && copy.micProcessing}
          {phase === "error" && copy.retryRecording}
        </div>

        {phase === "listening" ? (
          <button
            type="button"
            onClick={handleStop}
            aria-label={copy.stopRecording}
            className="h-24 w-24 rounded-full bg-red-600 text-white shadow-lg ring-8 ring-red-100 flex items-center justify-center hover:bg-red-700 focus:outline-none focus:ring-4 focus:ring-red-400 cursor-pointer transition-transform active:scale-95"
          >
            <Square className="h-9 w-9 fill-current" aria-hidden="true" />
          </button>
        ) : phase === "processing" ? (
          <div className="h-24 w-24 rounded-full bg-teal-700 text-white flex items-center justify-center">
            <Loader2 className="h-10 w-10 animate-spin" aria-hidden="true" />
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={handleStart}
            aria-label={copy.startRecording}
            className="h-24 w-24 rounded-full bg-[var(--brand-primary)] text-white shadow-lg ring-8 ring-teal-50 flex items-center justify-center hover:bg-[var(--brand-primary-hover)] focus:outline-none focus:ring-4 focus:ring-teal-500 disabled:opacity-50 cursor-pointer transition-transform active:scale-95"
          >
            <Mic className="h-10 w-10" aria-hidden="true" />
          </button>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {phase === "listening" && (
            <>
              <button
                type="button"
                onClick={handleStop}
                className="min-h-[48px] rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-base font-semibold text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer"
              >
                {copy.stopRecording}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                {copy.cancelRecording}
              </button>
            </>
          )}
          {phase === "error" && (
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[48px] rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-base font-semibold text-white hover:bg-[var(--brand-primary-hover)] flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {copy.retryRecording}
            </button>
          )}
        </div>

        <div aria-live="polite" className="min-h-[2rem] w-full">
          {interimText && (
            <p className="rounded-xl bg-white border border-teal-200 px-4 py-3 text-lg text-slate-900 text-left">
              {interimText}
            </p>
          )}
          {errorMsg && (
            <p role="alert" className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-base text-amber-950">
              {errorMsg}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleTypedSubmit} className="space-y-2.5">
        <label htmlFor="patient-text-fallback" className="block text-sm font-medium text-[var(--text-muted)]">
          {copy.typeInsteadLabel}
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            id="patient-text-fallback"
            rows={2}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder={copy.typeInsteadPlaceholder}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-lg text-slate-900 focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
          />
          <button
            type="submit"
            disabled={!typedText.trim() || disabled || phase === "processing"}
            className="min-h-[48px] shrink-0 rounded-xl border border-teal-700 bg-white px-5 py-3 text-base font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-40 cursor-pointer"
          >
            {copy.submitTextButton}
          </button>
        </div>
      </form>
    </div>
  );
}
