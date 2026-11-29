import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function PrivacyPage() {
  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 sm:px-8 h-16">
          <Link href="/" className="rounded-lg">
            <BrandMark />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand-primary)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 sm:px-8 py-10 space-y-6">
        <h1 className="text-3xl font-semibold">Privacy Policy</h1>
        <p className="text-sm text-[var(--text-muted)]">Last updated: November 2026</p>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Audio &amp; Voice Handling</h2>
          <p>
            Voice capture starts only after you give explicit consent. Microphone audio is processed to generate your text transcript and is discarded immediately after transcription—raw audio recordings are not saved by default.
          </p>

          <h2 className="text-lg font-semibold text-[var(--text-primary)]">2. Who Can See Your Summary</h2>
          <p>
            Only authorized clinicians signed in to your clinic&apos;s VaaniDoc account can view submitted consultation summaries, original transcripts, and follow-up answers. Records are strictly scoped to your clinic.
          </p>

          <h2 className="text-lg font-semibold text-[var(--text-primary)]">3. Retention &amp; Deletion</h2>
          <p>
            Verified text transcripts and structured pre-visit summaries are retained for your clinic&apos;s outpatient consultation workflow. Patients and clinics can request deletion of a consultation record at any time through the clinic reception desk or by emailing{" "}
            <a href="mailto:hello@vaanidoc.in" className="text-[var(--brand-primary)] underline">
              hello@vaanidoc.in
            </a>
            .
          </p>

          <h2 className="text-lg font-semibold text-[var(--text-primary)]">4. Non-Diagnostic Scope</h2>
          <p>
            VaaniDoc organizes patient-reported symptoms only. It does not diagnose medical conditions, prescribe medication, or determine clinical urgency.
          </p>
        </section>
      </main>
    </div>
  );
}
