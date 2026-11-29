import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function TermsPage() {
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
        <h1 className="text-3xl font-semibold">Terms of Use</h1>
        <p className="text-sm text-[var(--text-muted)]">Last updated: November 2026</p>

        <section className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 space-y-4 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">1. Pre-Consultation Intake Aid</h2>
          <p>
            VaaniDoc is a pre-visit communication and documentation aid for outpatient clinics. It is not a medical device and does not provide medical advice, diagnosis, or treatment recommendations.
          </p>

          <h2 className="text-lg font-semibold text-[var(--text-primary)]">2. Emergency Symptoms</h2>
          <p>
            If you are experiencing severe chest pain, difficulty breathing, fainting, or any medical emergency, do not wait to complete an online form—seek immediate emergency care or call 108 / 112 in India.
          </p>

          <h2 className="text-lg font-semibold text-[var(--text-primary)]">3. Clinic Responsibility</h2>
          <p>
            Attending clinicians remain solely responsible for verifying patient-reported intake notes and making all clinical assessments and decisions. For clinic pilot inquiries, contact{" "}
            <a href="mailto:hello@vaanidoc.in" className="text-[var(--brand-primary)] underline">
              hello@vaanidoc.in
            </a>
            .
          </p>
        </section>
      </main>
    </div>
  );
}
