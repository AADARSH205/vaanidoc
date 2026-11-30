"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Loader2, Mic, Play } from "lucide-react";
import type { PatientLanguage } from "@/lib/clinical/types";
import type { DoctorCopy } from "@/lib/i18n/doctor";

interface PatientVoicePlayerProps {
  consultationId: string;
  durationMs: number | null | undefined;
  patientLanguage: PatientLanguage;
  copy: DoctorCopy;
}

type PlayerState = "idle" | "loading" | "ready" | "error";

/**
 * Plays the patient's own opening complaint. The clip is fetched only when the
 * clinician asks for it, through the clinic-scoped audio route.
 */
export function PatientVoicePlayer({
  consultationId,
  durationMs,
  patientLanguage,
  copy,
}: PatientVoicePlayerProps) {
  const [state, setState] = useState<PlayerState>("idle");
  const [src, setSrc] = useState<string | null>(null);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    };
  }, []);

  if (!durationMs || durationMs <= 0) return null;

  const seconds = Math.max(1, Math.round(durationMs / 1000));

  async function handlePlay() {
    if (src) return;
    setState("loading");
    try {
      const res = await fetch(`/api/doctor/consultations/${consultationId}/audio`, {
        cache: "no-store",
      });
      if (!res.ok) throw new Error("audio_unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      urlRef.current = url;
      setSrc(url);
      setState("ready");
    } catch {
      setState("error");
    }
  }

  return (
    <div className="rounded-xl border border-[var(--brand-tint-border)] bg-[var(--brand-tint)]/45 p-3.5 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-accent-ink)]">
          <Mic className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          {copy.voiceHeading}
        </span>
        <span className="text-xs font-medium text-[var(--brand-accent-ink)] tabular-nums">
          {copy.langNames[patientLanguage]} · {seconds}s
        </span>
      </div>

      {state !== "ready" && (
        <button
          type="button"
          onClick={handlePlay}
          disabled={state === "loading"}
          className="min-h-[38px] inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-60 cursor-pointer transition-colors"
        >
          {state === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <Play className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          )}
          {state === "loading" ? copy.voiceLoading : copy.voicePlay}
        </button>
      )}

      {src && (
        <audio
          controls
          autoPlay
          src={src}
          className="w-full"
          aria-label={copy.voiceHeading}
        />
      )}

      {state === "error" && (
        <p className="flex items-start gap-1.5 text-xs text-[var(--status-uncertain-ink)]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-px" strokeWidth={1.5} aria-hidden="true" />
          {copy.voiceUnavailable}
        </p>
      )}
    </div>
  );
}
