/**
 * Honest hackathon attribution. Wispr Flow is the hands-free build tool for the
 * Scaler × Wispr Flow hackathon, not the runtime speech engine (Gemini powers STT/TTS).
 */
export function WisprFlowBadge({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] ${className}`}
      title="Built for the Scaler × Wispr Flow 'India Runs on Voice' hackathon"
    >
      <span aria-hidden="true">🎙️</span>
      Wispr Flow Hackathon Build
    </span>
  );
}
