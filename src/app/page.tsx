import Link from "next/link";
import { ArrowRight, CheckCircle2, FileText, Mic } from "lucide-react";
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

          <div className="lg:col-span-7">
            <InteractiveIntakePreview />
          </div>
        </section>

        <section className="grid gap-6 sm:grid-cols-3 border-t border-[var(--border-hairline)] pt-10">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <Mic className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Marathi and Hindi speech</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Spoken mixed-language complaints are recorded verbatim in Devanagari without silent rewriting.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Patient checks before submit</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Every edit updates the intake record and keeps the original line intact for the doctor to compare.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
              <FileText className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              <span>Intake only, never diagnosis</span>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Negative and unknown answers stay separate from reported symptoms, with zero automated triage scoring.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
