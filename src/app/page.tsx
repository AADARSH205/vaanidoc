import Link from "next/link";
import { ArrowRight, Mic, ShieldCheck, Stethoscope } from "lucide-react";
import { getRuntimeMode } from "@/lib/env";
import { DemoModeBanner } from "@/components/DemoModeBanner";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const { isDemoMode } = getRuntimeMode();

  return (
    <div className="min-h-dvh flex flex-col">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 py-4">
          <span className="text-xl font-bold tracking-tight text-[var(--brand-primary)]">
            VaaniDoc
          </span>
          <Link
            href="/doctor"
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Stethoscope className="h-4 w-4 text-[var(--brand-primary)]" aria-hidden="true" />
            Doctor Portal
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 sm:px-6 py-10 sm:py-16 space-y-12">
        <section className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1 text-xs font-semibold text-teal-800">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Pre-consultation communication assistant • Non-diagnostic
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
              Every patient heard, in their own voice.
            </h1>
            <p className="text-lg text-[var(--text-muted)] max-w-xl leading-relaxed">
              Speak naturally in Marathi or Hindi. VaaniDoc records your symptoms verbatim, asks simple follow-up questions, lets you verify and edit every word, and shares a structured summary with your doctor.
            </p>
            <div className="flex flex-wrap gap-3.5 pt-2">
              <Link
                href="/intake"
                className="min-h-[54px] inline-flex items-center gap-2.5 rounded-2xl bg-[var(--brand-primary)] px-6 py-3.5 text-lg font-semibold text-white shadow-sm hover:bg-[var(--brand-primary-hover)]"
              >
                <Mic className="h-5 w-5" aria-hidden="true" />
                Start Patient Intake (मराठी / हिन्दी)
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </Link>
              <Link
                href="/doctor"
                className="min-h-[54px] inline-flex items-center gap-2 rounded-2xl border border-slate-300 bg-white px-6 py-3.5 text-lg font-semibold text-slate-800 hover:bg-slate-50"
              >
                Open Doctor Dashboard
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              How Patient Meaning Verification Works
            </p>
            <ol className="space-y-3.5 text-sm sm:text-base text-slate-700">
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 font-bold text-teal-800">
                  1
                </span>
                <span>Patient chooses Marathi or Hindi, consents, and speaks freely.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 font-bold text-teal-800">
                  2
                </span>
                <span>Original words stay preserved while clinician-approved follow-ups clarify missing details.</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-teal-50 font-bold text-teal-800">
                  3
                </span>
                <span>Patient reviews, edits, listens, and confirms before sharing with an authorized doctor.</span>
              </li>
            </ol>
          </div>
        </section>

        <footer className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-[var(--text-muted)]">
          VaaniDoc supports consultation preparation only. It does not diagnose, prescribe, or perform autonomous triage.
        </footer>
      </main>
    </div>
  );
}
