"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, Mic, RotateCcw, Square, X } from "lucide-react";
import type { PatientLanguage } from "@/lib/clinical/types";
import type { PatientCopy } from "@/lib/i18n/patient";
import { BrowserPcmRecorder, computeRmsEnergy } from "@/lib/audio/pcm-recorder";
import { startLiveTranscribeSession, type LiveTranscribeHandle } from "@/lib/audio/live-transcribe-client";
import { RequestTimeoutError } from "@/lib/http/fetch-with-timeout";

interface VoiceRecorderButtonProps {
  language: PatientLanguage;
  copy: PatientCopy;
  onTranscriptReady: (transcript: string) => void | Promise<void>;
  /** Optional: receives the captured WAV so the consultation can keep the patient's own voice. */
  onAudioCaptured?: (audio: { wavBytes: Uint8Array; durationMs: number }) => void | Promise<void>;
  disabled?: boolean;
  showSampleChips?: boolean;
}

type MicPhase = "ready" | "requesting" | "listening" | "processing" | "success" | "error";

function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function VoiceRecorderButton({
  language,
  copy,
  onTranscriptReady,
  onAudioCaptured,
  disabled,
  showSampleChips = false,
}: VoiceRecorderButtonProps) {
  const [phase, setPhase] = useState<MicPhase>("ready");
  const [interimText, setInterimText] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [typedText, setTypedText] = useState("");
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const recorderRef = useRef<BrowserPcmRecorder | null>(null);
  const liveRef = useRef<LiveTranscribeHandle | null>(null);
  const livePromiseRef = useRef<Promise<LiveTranscribeHandle> | null>(null);

  useEffect(() => {
    if (phase !== "listening") return;
    const id = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [phase]);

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
    setAudioLevel(0);
    setElapsedSeconds(0);
    setPhase("requesting");

    const pendingChunks: Int16Array[] = [];
    const recorder = new BrowserPcmRecorder();
    recorderRef.current = recorder;

    try {
      await recorder.start((pcmChunk) => {
        const rms = computeRmsEnergy(pcmChunk);
        setAudioLevel(Math.min(1, rms * 12));
        if (liveRef.current) {
          liveRef.current.sendPcmChunk(pcmChunk);
        } else {
          pendingChunks.push(pcmChunk);
        }
      });

      setPhase("listening");

      const livePromise = startLiveTranscribeSession({
        language,
        onInterim: (t) => setInterimText(t),
        onFinalChunk: (t) => setInterimText(t),
      });
      livePromiseRef.current = livePromise;
      const liveHandle = await livePromise;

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
      setAudioLevel(0);

      if (
        err instanceof DOMException &&
        (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")
      ) {
        setErrorMsg(copy.micPermissionDenied);
      } else if (
        err instanceof DOMException &&
        (err.name === "NotFoundError" ||
          err.name === "DevicesNotFoundError" ||
          err.name === "NotSupportedError" ||
          err.name === "NotReadableError")
      ) {
        setErrorMsg(copy.micHardwareNotFound);
      } else if (err instanceof RequestTimeoutError) {
        setErrorMsg(copy.networkTimeoutError);
      } else {
        setErrorMsg(copy.genericError);
      }
      setPhase("error");
    }
  }

  async function handleStop() {
    if (!recorderRef.current) return;
    setPhase("processing");
    setAudioLevel(0);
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
      const text = liveHandle ? await liveHandle.finish(result.wavBytes) : "";
      liveRef.current = null;
      if (!text.trim() || text.trim() === "[silence]") {
        setErrorMsg(copy.micTooShort);
        setPhase("error");
        return;
      }
      setPhase("success");
      setInterimText(text.trim());
      if (onAudioCaptured && result.wavBytes.byteLength > 0) {
        try {
          await onAudioCaptured({
            wavBytes: result.wavBytes,
            durationMs: Math.max(0, elapsedSeconds * 1000),
          });
        } catch {
          // Saving the voice clip must never block the intake itself.
        }
      }
      await onTranscriptReady(text.trim());
      setPhase("ready");
      setInterimText("");
    } catch (err) {
      liveRef.current = null;
      if (err instanceof RequestTimeoutError) {
        setErrorMsg(copy.networkTimeoutError);
      } else if (err instanceof Error && err.message === "transcription_failed") {
        setErrorMsg(copy.transcriptionFailed);
      } else {
        setErrorMsg(copy.genericError);
      }
      setPhase("error");
    }
  }

  function handleCancel() {
    recorderRef.current?.cancel();
    liveRef.current?.cancel();
    recorderRef.current = null;
    liveRef.current = null;
    livePromiseRef.current = null;
    setAudioLevel(0);
    setElapsedSeconds(0);
    setInterimText("");
    setErrorMsg(null);
    setPhase("ready");
  }

  async function handleTypedSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = typedText.trim();
    if (!clean || disabled || phase === "processing") return;
    try {
      await onTranscriptReady(clean);
      setTypedText("");
    } catch {
      // Preserve typed text so patient does not lose edits on network failure
    }
  }

  const barMultipliers = [0.45, 0.8, 1.0, 0.72, 0.4];
  const busy = disabled || phase === "processing" || phase === "requesting";

  return (
    <div className="space-y-5">
      <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-6 text-center">
        <div className="text-sm font-medium text-[var(--brand-primary)] flex items-center gap-2">
          {phase === "ready" && copy.micReady}
          {phase === "requesting" && copy.micRequesting}
          {phase === "listening" && (
            <>
              <span>{copy.micListening}</span>
              <span className="font-mono-id rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)] px-2 py-0.5 text-xs text-[var(--text-primary)]">
                {formatDuration(elapsedSeconds)}
              </span>
            </>
          )}
          {phase === "processing" && copy.micProcessing}
          {phase === "success" && (
            <span className="inline-flex items-center gap-1.5 text-[var(--pine-ink)]">
              <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {copy.micSuccessCaptured}
            </span>
          )}
          {phase === "error" && (
            <span className="text-[var(--status-uncertain-ink)]">{copy.retryRecording}</span>
          )}
        </div>

        {phase === "listening" ? (
          <div className="flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={handleStop}
              aria-label={copy.stopRecording}
              className="h-20 w-20 rounded-full bg-[var(--status-emergency-ink)] text-white ring-4 ring-[var(--status-emergency-bg)] flex items-center justify-center hover:opacity-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--status-emergency-ink)] cursor-pointer transition-transform active:scale-[0.97]"
            >
              <Square className="h-8 w-8 fill-current" strokeWidth={1.5} aria-hidden="true" />
            </button>
            <div className="flex items-end justify-center gap-1.5 h-5" aria-hidden="true">
              {barMultipliers.map((mult, idx) => {
                const heightPx = Math.max(4, Math.round(4 + audioLevel * 16 * mult));
                return (
                  <span
                    key={idx}
                    style={{ height: `${heightPx}px` }}
                    className="w-1 rounded-full bg-[var(--brand-primary)] transition-[height] duration-75"
                  />
                );
              })}
            </div>
          </div>
        ) : phase === "processing" || phase === "requesting" ? (
          <div className="h-20 w-20 rounded-full bg-[var(--brand-primary)] text-white flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" strokeWidth={1.5} aria-hidden="true" />
          </div>
        ) : phase === "success" ? (
          <div className="h-20 w-20 rounded-full bg-[var(--pine-primary)] text-white flex items-center justify-center">
            <CheckCircle2 className="h-9 w-9" strokeWidth={1.5} aria-hidden="true" />
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={handleStart}
            aria-label={copy.startRecording}
            className="h-20 w-20 rounded-full bg-[var(--brand-primary)] text-white ring-4 ring-[var(--brand-tint)] flex items-center justify-center hover:bg-[var(--brand-primary-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] disabled:opacity-50 cursor-pointer transition-[background-color,transform] active:scale-[0.97]"
          >
            <Mic className="h-8 w-8" strokeWidth={1.5} aria-hidden="true" />
          </button>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          {phase === "listening" && (
            <>
              <button
                type="button"
                onClick={handleStop}
                className="min-h-[44px] rounded-[10px] bg-[var(--brand-primary)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] cursor-pointer transition-colors"
              >
                {copy.stopRecording}
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="min-h-[44px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                {copy.cancelRecording}
              </button>
            </>
          )}
          {phase === "error" && (
            <button
              type="button"
              disabled={disabled}
              onClick={handleStart}
              className="min-h-[44px] rounded-[10px] bg-[var(--brand-primary)] px-5 py-2 text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {copy.retryRecording}
            </button>
          )}
        </div>

        <div aria-live="polite" className="min-h-[1.5rem] w-full">
          {interimText && (
            <p className="rounded-lg bg-[var(--bg-surface)] border border-[var(--brand-tint-border)] px-4 py-3 text-base text-[var(--text-primary)] text-left">
              {interimText}
            </p>
          )}
          {errorMsg && (
            <p
              role="alert"
              className="rounded-lg bg-[var(--status-uncertain-bg)] border border-[var(--status-uncertain-border)] px-4 py-3 text-sm text-[var(--status-uncertain-ink)]"
            >
              {errorMsg}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleTypedSubmit} className="space-y-3">
        <label htmlFor="patient-text-fallback" className="block text-sm font-medium text-[var(--text-secondary)]">
          {copy.typeInsteadLabel}
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <textarea
            id="patient-text-fallback"
            rows={2}
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder={copy.typeInsteadPlaceholder}
            className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
          />
          <button
            type="submit"
            disabled={!typedText.trim() || busy}
            className="min-h-[44px] shrink-0 rounded-[10px] border border-[var(--brand-primary)] bg-[var(--bg-surface)] px-5 py-2.5 text-sm font-medium text-[var(--brand-primary)] hover:bg-[var(--brand-tint)] disabled:opacity-40 cursor-pointer transition-colors"
          >
            {copy.submitTextButton}
          </button>
        </div>

        {showSampleChips && copy.samplePhrases.length > 0 && (
          <div className="pt-1 space-y-2">
            <span className="block text-xs text-[var(--text-muted)]">
              {copy.sampleChipsLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {copy.samplePhrases.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  disabled={busy}
                  onClick={() => setTypedText(sample.text)}
                  className="min-h-[34px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-raised)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--brand-tint-border)] hover:bg-[var(--brand-tint)] hover:text-[var(--brand-accent-ink)] transition-colors cursor-pointer"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
