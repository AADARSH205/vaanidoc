import Link from "next/link";
import { ArrowRight, CheckCircle2, Globe2, Lock, Mic, ShieldAlert, Stethoscope } from "lucide-react";
import { getRuntimeMode } from "@/lib/env";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";
import { InteractiveIntakePreview } from "@/components/landing/InteractiveIntakePreview";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { isDemoMode } = getRuntimeMode();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-8 h-16">
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] rounded-lg"
          >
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
          <div className="lg:col-span-5 min-w-0 space-y-5">
            <p className="text-sm font-medium text-[var(--brand-primary)]">
              Pre-consultation voice intake for clinics in India
            </p>
            <h1 className="text-3xl sm:text-[44px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-[1.12]">
              Every patient heard, in their own voice
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
              Patients often struggle to describe nuanced symptoms when they and their doctor do not share a language. Speak naturally in Marathi, Hindi, or English before your consultation, review every captured word, and share a clear summary in the doctor&apos;s language.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/intake"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-5 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors"
              >
                <Mic className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                Start patient intake (मराठी / हिन्दी / EN)
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link
                href="/doctor"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors"
              >
                <Stethoscope className="h-[18px] w-[18px] text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
                Open doctor portal
              </Link>
            </div>
          </div>

          <div id="walkthrough" className="lg:col-span-7 min-w-0">
            <InteractiveIntakePreview />
          </div>
        </section>

        {/* Three Core Patient Steps: Speak, Verify, Share */}
        <section
          aria-labelledby="how-it-works-heading"
          className="border-t border-[var(--border-hairline)] pt-12 space-y-6"
        >
          <div className="space-y-1">
            <h2 id="how-it-works-heading" className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              Three steps before you see the doctor
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Designed so patients stay in control of their words from first recording to final confirmation.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5">
              <span className="font-mono-id inline-block rounded-md bg-[var(--brand-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--brand-accent-ink)]">
                01 Speak
              </span>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Explain in Marathi, Hindi, or English
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Pick your language, confirm initial recording consent, and describe symptoms by voice (16kHz PCM streaming) or typing. One clinician-approved follow-up question at a time clarifies missing details.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5">
              <span className="font-mono-id inline-block rounded-md bg-[var(--brand-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--brand-accent-ink)]">
                02 Verify
              </span>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Check, edit, and listen back
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Inspect your transcribed complaint and answers before submission. Edit any misheard word by typing or re-recording while your original transcript and edit history remain preserved.
              </p>
            </div>

            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5">
              <span className="font-mono-id inline-block rounded-md bg-[var(--pine-tint)] px-2.5 py-0.5 text-xs font-medium text-[var(--pine-ink)]">
                03 Share
              </span>
              <h3 className="text-base font-semibold text-[var(--text-primary)]">
                Confirm to send to your doctor
              </h3>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Read or listen to the final summary in your language and confirm submission explicitly. A unique token prints only after database persistence succeeds, ready for clinic review.
              </p>
            </div>
          </div>
        </section>

        {/* Privacy, Clinical Safety & Supported Languages */}
        <section
          aria-labelledby="trust-safety-heading"
          className="border-t border-[var(--border-hairline)] pt-12 space-y-6"
        >
          <div className="space-y-1">
            <h2 id="trust-safety-heading" className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              Privacy, clinical safety, and languages
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              Built around explicit patient consent, strict clinic authorization, and non-diagnostic boundaries.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <Globe2 className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
                <span>Supported languages</span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Marathi, Hindi, and English interfaces, speech transcription, and summary readback for patients. English, Hindi, and Marathi structured summaries for authorized doctors.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <Lock className="h-4 w-4 text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
                <span>Privacy and audio handling</span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Consent is recorded before speech capture begins. Raw microphone audio is not stored after transcription, and all clinic records are protected by Supabase Row Level Security.
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                <ShieldAlert className="h-4 w-4 text-[var(--pine-primary)]" strokeWidth={1.5} aria-hidden="true" />
                <span>Non-diagnostic clinical scope</span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Reports distinguish Yes, No, Unknown, and Not reported without guessing. VaaniDoc never diagnoses, prescribes, or autonomously triages, and doctor notes stay strictly separate.
              </p>
            </div>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            VaaniDoc prepares pre-consultation notes only. All medical assessment rests with the attending clinician.
          </span>
          <Link href="/doctor/login" className="font-medium text-[var(--brand-primary)] hover:underline">
            Clinician sign in
          </Link>
        </footer>
      </main>
    </div>
  );
}
