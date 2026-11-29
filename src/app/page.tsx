import Link from "next/link";
import { ArrowRight, CheckCircle2, ClipboardList, Database, Mic, Volume2 } from "lucide-react";
import { getRuntimeMode } from "@/lib/env";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";
import { InteractiveIntakePreview } from "@/components/landing/InteractiveIntakePreview";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { isDemoMode } = getRuntimeMode();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-8 h-16">
          <Link href="/" className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] rounded-lg">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-4">
            <Link
              href="/doctor"
              className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              Doctor portal
            </Link>
            <Link
              href="/intake"
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-4 py-1.5 text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors"
            >
              Start intake
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8 py-10 sm:py-16 space-y-16">
        <section className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-sm font-medium text-[var(--brand-primary)]">
              Outpatient clinics in India
            </p>
            <h1 className="text-3xl sm:text-[44px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-[1.12]">
              Every patient heard, in their own voice
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
              Patients explain what brings them in using Marathi or Hindi. VaaniDoc preserves their original words, asks missing intake questions one at a time, and prepares a clear note for the doctor.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/intake"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-5 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors"
              >
                <Mic className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                Start patient intake
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link
                href="/doctor"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors"
              >
                Open doctor queue
              </Link>
            </div>
          </div>

          <div id="walkthrough" className="lg:col-span-7">
            <InteractiveIntakePreview />
          </div>
        </section>

        <section
          aria-label="Core capabilities"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 border-t border-[var(--border-hairline)] pt-10"
        >
          <Link
            href="/intake"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 hover:border-[var(--brand-tint-border)] transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <Mic className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
              <span>16kHz voice capture</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Browser AudioWorklet records 16kHz PCM and streams live Marathi or Hindi speech with WAV fallback.
            </p>
          </Link>

          <Link
            href="/intake"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 hover:border-[var(--brand-tint-border)] transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <Volume2 className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Intake, TTS readback &amp; confirm</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Step-by-step intake with voice or text corrections, spoken summary playback, and final consent lock.
            </p>
          </Link>

          <a
            href="#walkthrough"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 hover:border-[var(--brand-tint-border)] transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <ClipboardList className="h-4 w-4 text-[var(--pine-primary)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Clinical UI &amp; walkthrough</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Interactive sample cases show verbatim transcripts, edits, and English, Hindi, or Marathi doctor summaries.
            </p>
          </a>

          <Link
            href="/doctor"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2 hover:border-[var(--brand-tint-border)] transition-colors"
          >
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <Database className="h-4 w-4 text-[var(--pine-primary)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Supabase clinic queue</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Authenticated doctor portal backed by PostgreSQL RLS for searching records and saving clinical notes.
            </p>
          </Link>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            Built for pre-consultation preparation only. VaaniDoc never diagnoses, prescribes, or performs autonomous triage.
          </span>
          <Link href="/doctor/login" className="font-medium text-[var(--brand-primary)] hover:underline">
            Doctor sign in
          </Link>
        </footer>
      </main>
    </div>
  );
}
