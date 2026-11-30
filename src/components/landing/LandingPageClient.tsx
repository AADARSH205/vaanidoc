"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Globe2,
  Lock,
  Mail,
  Mic,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import type { PatientLanguage } from "@/lib/clinical/types";
import { getLandingCopy } from "@/lib/i18n/landing";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";
import { InteractiveIntakePreview } from "@/components/landing/InteractiveIntakePreview";

interface LandingPageClientProps {
  isDemoMode: boolean;
  judgeLoginEnabled?: boolean;
}

const LANG_OPTIONS: Array<{ id: PatientLanguage; label: string }> = [
  { id: "en", label: "EN" },
  { id: "mr", label: "मराठी" },
  { id: "hi", label: "हिन्दी" },
];

export function LandingPageClient({
  isDemoMode,
  judgeLoginEnabled = false,
}: LandingPageClientProps) {
  const [lang, setLang] = useState<PatientLanguage>("en");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const copy = getLandingCopy(lang);

  return (
    <div
      lang={lang}
      className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden"
    >
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 sm:px-8 h-16">
          <Link
            href="/"
            className="focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] rounded-lg shrink-0"
          >
            <BrandMark />
          </Link>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div
              role="group"
              aria-label="Page language"
              className="inline-flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLang(opt.id)}
                  className={`min-h-[32px] rounded-md px-2 sm:px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    lang === opt.id
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(17,24,39,0.06)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <Link
              href="/intake"
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary)] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors shrink-0"
            >
              {copy.headerStartIntake}
            </Link>
          </div>
        </div>
      </header>

      {judgeLoginEnabled && (
        <div className="border-b border-[var(--brand-tint-border)] bg-[var(--brand-tint)] print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5 sm:px-8">
            <p className="text-xs text-[var(--brand-accent-ink)] sm:text-sm">
              <span className="font-semibold">Hackathon judges:</span> open the demo clinic
              instantly — no password needed.
            </p>
            <Link
              href="/doctor/login#judge-access"
              className="inline-flex min-h-[32px] items-center gap-1.5 rounded-md bg-[var(--brand-primary)] px-3 py-1 text-xs font-medium text-white transition-colors hover:bg-[var(--brand-primary-hover)]"
            >
              Judge access
              <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8 py-10 sm:py-16 space-y-16">
        {/* Hero + Live Interactive Walkthrough */}
        <section className="grid gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-5 min-w-0 space-y-5">
            <p className="text-sm font-medium text-[var(--brand-primary)]">
              {copy.heroEyebrow}
            </p>
            <h1 className="text-3xl sm:text-[44px] font-semibold tracking-[-0.02em] text-[var(--text-primary)] leading-[1.12]">
              {copy.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
              {copy.heroSubtitle}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/intake"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-5 py-3 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors"
              >
                <Mic className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
                {copy.heroPrimaryCta}
                <ArrowRight className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </Link>
              <Link
                href="/doctor"
                className="min-h-[48px] inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-3 text-base font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors"
              >
                <Stethoscope className="h-[18px] w-[18px] text-[var(--brand-primary)]" strokeWidth={1.5} aria-hidden="true" />
                {copy.heroSecondaryCta}
              </Link>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 border-t border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)]">
              {copy.trustSignals.map((signal) => (
                <span key={signal} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--pine-primary)] shrink-0" strokeWidth={1.5} aria-hidden="true" />
                  {signal}
                </span>
              ))}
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
              {copy.howHeading}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              {copy.howSubtitle}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {copy.steps.map((step) => (
              <div
                key={step.badge}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 space-y-2.5"
              >
                <span
                  className={`font-mono-id inline-block rounded-md px-2.5 py-0.5 text-xs font-medium ${
                    step.tone === "pine"
                      ? "bg-[var(--pine-tint)] text-[var(--pine-ink)]"
                      : "bg-[var(--brand-tint)] text-[var(--brand-accent-ink)]"
                  }`}
                >
                  {step.badge}
                </span>
                <h3 className="text-base font-semibold text-[var(--text-primary)]">
                  {step.title}
                </h3>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* For Clinics Section */}
        <section
          id="for-clinics"
          aria-labelledby="for-clinics-heading"
          className="border-t border-[var(--border-hairline)] pt-12 space-y-6"
        >
          <div className="rounded-2xl border border-[var(--doctor-border)] bg-[var(--doctor-surface)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--brand-primary)]">
                  <Building2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  {copy.clinicsEyebrow}
                </p>
                <h2 id="for-clinics-heading" className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                  {copy.clinicsHeading}
                </h2>
                <p className="text-sm sm:text-base text-[var(--text-secondary)]">
                  {copy.clinicsSubtitle}
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <a
                  href="mailto:hello@vaanidoc.in?subject=VaaniDoc%20OPD%20Clinic%20Pilot"
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-[10px] bg-[var(--brand-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-primary-hover)] transition-colors"
                >
                  <Mail className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  {copy.clinicsPilotCta}
                </a>
                <Link
                  href="/doctor/login"
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] transition-colors"
                >
                  {copy.clinicsPortalCta}
                </Link>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {copy.clinicsCards.map((card) => (
                <div
                  key={card.title}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 space-y-1.5"
                >
                  <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    {card.title}
                  </h3>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {card.body}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Privacy, Retention & Clinical Safety */}
        <section
          aria-labelledby="trust-safety-heading"
          className="border-t border-[var(--border-hairline)] pt-12 space-y-6"
        >
          <div className="space-y-1">
            <h2 id="trust-safety-heading" className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              {copy.privacyHeading}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              {copy.privacySubtitle}
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {copy.privacyCards.map((card, i) => {
              const Icon = i === 0 ? Globe2 : i === 1 ? Lock : ShieldAlert;
              return (
                <div key={card.title} className="space-y-2">
                  <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                    <Icon
                      className={`h-4 w-4 ${i === 2 ? "text-[var(--pine-primary)]" : "text-[var(--brand-primary)]"}`}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                    <span>{card.title}</span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {card.body}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* FAQ */}
        <section
          aria-labelledby="faq-heading"
          className="border-t border-[var(--border-hairline)] pt-12 space-y-6"
        >
          <div className="space-y-1">
            <h2 id="faq-heading" className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
              {copy.faqHeading}
            </h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)]">
              {copy.faqSubtitle}
            </p>
          </div>

          <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden">
            {copy.faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[var(--bg-canvas)] transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-medium text-[var(--text-primary)]">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-[var(--text-secondary)] leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Single Footer with Disclaimer, Privacy, Terms, Contact & Clinician Sign-in */}
        <footer className="border-t border-[var(--border-hairline)] pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
          <span>{copy.footerDisclaimer}</span>
          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-4 shrink-0">
            <Link href="/privacy" className="hover:text-[var(--text-primary)] transition-colors">
              {copy.footerPrivacy}
            </Link>
            <Link href="/terms" className="hover:text-[var(--text-primary)] transition-colors">
              {copy.footerTerms}
            </Link>
            <a
              href={`mailto:${copy.footerContact}`}
              className="hover:text-[var(--text-primary)] transition-colors"
            >
              {copy.footerContact}
            </a>
            <Link href="/doctor/login" className="font-medium text-[var(--brand-primary)] hover:underline">
              {copy.footerClinician}
            </Link>
          </nav>
        </footer>
      </main>
    </div>
  );
}
