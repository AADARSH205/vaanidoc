export const GEMINI_FAST_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.8-flash",
] as const;

export const GEMINI_TTS_MODELS = [
  "gemini-3.8-flash-tts",
  "gemini-3.8-flash-lite-tts",
] as const;

export const GEMINI_LIVE_MODEL = "gemini-3.5-transcribe-live" as const;

export const GEMINI_HEALTHCHECK_MODELS = [
  ...GEMINI_FAST_MODELS.map((model) => ({ model, purpose: "analysis" as const })),
  ...GEMINI_TTS_MODELS.map((model) => ({ model, purpose: "tts" as const })),
  { model: GEMINI_LIVE_MODEL, purpose: "live_transcription" as const },
];
