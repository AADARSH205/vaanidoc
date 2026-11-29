"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, ChevronRight, LogOut, Search } from "lucide-react";
import type {
  ConsultationRecord,
  DoctorLanguage,
  DoctorProfileRecord,
  PatientLanguage,
} from "@/lib/clinical/types";
import { isSyntheticDemoCode } from "@/lib/db/demo-seed-data";
import { formatClinicTimestamp } from "@/lib/format-date";
import { useDebounce } from "@/lib/hooks/use-debounce";
import { fetchWithTimeout } from "@/lib/http/fetch-with-timeout";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";

interface DoctorDashboardClientProps {
  initialDoctor: DoctorProfileRecord;
  initialConsultations: ConsultationRecord[];
  isDemoMode: boolean;
}

export function DoctorDashboardClient({
  initialDoctor,
  initialConsultations,
  isDemoMode,
}: DoctorDashboardClientProps) {
  const router = useRouter();
  const [doctor, setDoctor] = useState(initialDoctor);
  const [consultations, setConsultations] = useState(initialConsultations);
  const [statusFilter, setStatusFilter] = useState<"all" | "submitted" | "reviewed">("all");
  const [langFilter, setLangFilter] = useState<"all" | PatientLanguage>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingList, setLoadingList] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const debouncedQuery = useDebounce(searchQuery, 260);
  const firstMountRef = useRef(true);

  async function refreshQueue(nextStatus: "all" | "submitted" | "reviewed", q: string) {
    setLoadingList(true);
    setActionError(null);
    try {
      const params = new URLSearchParams({ status: nextStatus });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetchWithTimeout(`/api/doctor/consultations?${params.toString()}`, {
        timeoutMs: 12_000,
      });
      if (res.ok) {
        const data = (await res.json()) as { consultations: ConsultationRecord[] };
        setConsultations(data.consultations);
      } else {
        setActionError("Could not refresh queue right now.");
      }
    } catch {
      setActionError("Network timeout while refreshing queue.");
    } finally {
      setLoadingList(false);
    }
  }

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    void refreshQueue(statusFilter, debouncedQuery);
  }, [debouncedQuery, statusFilter]);

  async function handleLanguageChange(lang: DoctorLanguage) {
    setActionError(null);
    try {
      const res = await fetchWithTimeout("/api/doctor/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        timeoutMs: 10_000,
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: DoctorProfileRecord };
        setDoctor(data.profile);
      }
    } catch {
      setActionError("Could not update language preference.");
    }
  }

  async function handleLogout() {
    await fetchWithTimeout("/api/doctor/logout", { method: "POST", timeoutMs: 8000 }).catch(() => {});
    router.push("/doctor/login");
    router.refresh();
  }

  const visibleConsultations = useMemo(() => {
    if (langFilter === "all") return consultations;
    return consultations.filter((c) => c.patient_language === langFilter);
  }, [consultations, langFilter]);

  const counts = useMemo(() => {
    const pending = consultations.filter((c) => c.status === "submitted").length;
    const reviewed = consultations.filter((c) => c.status === "reviewed").length;
    return {
      total: consultations.length,
      pending,
      reviewed,
    };
  }, [consultations]);

  const clinicLabel =
    doctor.clinic_id === "default-clinic" ? "VaaniDoc Outpatient Clinic" : doctor.clinic_id;

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-8 py-3.5">
          <div className="flex items-center gap-4">
            <Link href="/" className="rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]">
              <BrandMark size="sm" />
            </Link>
            <span className="hidden sm:inline-block h-5 w-px bg-[var(--border-hairline)]" aria-hidden="true" />
            <div>
              <h1 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                Outpatient intake queue
              </h1>
              <p className="text-xs text-[var(--text-muted)]">
                {doctor.full_name} · {clinicLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-2">
              Summary language
              <select
                value={doctor.preferred_language}
                onChange={(e) => handleLanguageChange(e.target.value as DoctorLanguage)}
                className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1 text-sm font-medium text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[38px] rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <LogOut className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.5} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <section aria-label="Queue overview" className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Shown in view</p>
            <p className="text-2xl sm:text-[28px] font-medium text-[var(--text-primary)] tabular-nums mt-1 leading-none">
              {counts.total}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Pending review</p>
            <p className="text-2xl sm:text-[28px] font-medium text-[var(--brand-primary)] tabular-nums mt-1 leading-none">
              {counts.pending}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3.5">
            <p className="text-xs text-[var(--text-muted)]">Reviewed</p>
            <p className="text-2xl sm:text-[28px] font-medium text-[var(--pine-primary)] tabular-nums mt-1 leading-none">
              {counts.reviewed}
            </p>
          </div>
        </section>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              {(["all", "submitted", "reviewed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`min-h-[34px] rounded-md px-3.5 py-1 text-sm font-medium transition-colors cursor-pointer ${
                    statusFilter === tab
                      ? "bg-[var(--brand-primary)] text-white"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-raised)]"
                  }`}
                >
                  {tab === "all" ? "All" : tab === "submitted" ? "Pending review" : "Reviewed"}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-[10px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1">
              {(
                [
                  { id: "all", label: "All languages" },
                  { id: "mr", label: "Marathi" },
                  { id: "hi", label: "Hindi" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLangFilter(item.id)}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                    langFilter === item.id
                      ? "bg-[var(--bg-raised)] text-[var(--text-primary)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void refreshQueue(statusFilter, searchQuery);
            }}
            className="flex gap-2 w-full lg:w-auto"
          >
            <div className="relative flex-1 lg:w-72">
              <Search
                className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-3"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search code or symptom"
                className="w-full min-h-[40px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] pl-9 pr-3 text-sm text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[40px] rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-raised)] cursor-pointer transition-colors"
            >
              Search
            </button>
          </form>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Sorted chronologically by submission time. VaaniDoc does not triage or reorder patients. Items marked Synthetic sample contain fictional demonstration records.
        </p>

        {actionError && (
          <div role="alert" className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]">
            {actionError}
          </div>
        )}

        {loadingList ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
            Updating queue...
          </div>
        ) : visibleConsultations.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center text-base text-[var(--text-secondary)]">
            No submitted consultations match the current filter.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-hairline)] rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[0_1px_3px_rgba(17,24,39,0.04)] overflow-hidden">
            {visibleConsultations.map((c) => {
              const synthetic = isSyntheticDemoCode(c.consultation_code);
              return (
                <Link
                  key={c.id}
                  href={`/doctor/consultations/${c.id}`}
                  className="block px-4 sm:px-6 py-4 hover:bg-[var(--bg-canvas)] transition-colors group"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-2 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono-id rounded-md bg-[var(--bg-raised)] px-2.5 py-0.5 text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                          {c.consultation_code}
                        </span>

                        <span className="text-xs font-medium text-[var(--text-secondary)]">
                          {c.patient_language === "mr" ? "Marathi" : "Hindi"}
                        </span>

                        {synthetic && (
                          <span className="rounded-md bg-[var(--status-uncertain-bg)] border border-[var(--status-uncertain-border)] px-2 py-0.5 text-xs font-medium text-[var(--status-uncertain-ink)]">
                            Synthetic sample
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <span
                            className={`h-2 w-2 rounded-full ${
                              c.status === "reviewed"
                                ? "bg-[var(--pine-primary)]"
                                : "bg-[var(--brand-primary)]"
                            }`}
                            aria-hidden="true"
                          />
                          <span
                            className={
                              c.status === "reviewed"
                                ? "text-[var(--pine-ink)]"
                                : "text-[var(--text-secondary)]"
                            }
                          >
                            {c.status === "reviewed" ? "Reviewed" : "Pending review"}
                          </span>
                        </span>

                        {c.uncertain_segments.length > 0 && (
                          <span className="text-xs font-medium text-[var(--status-uncertain-ink)]">
                            {c.uncertain_segments.length} unclear segment
                            {c.uncertain_segments.length > 1 ? "s" : ""}
                          </span>
                        )}

                        {c.emergency_flag_detected && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--status-emergency-bg)] border border-[var(--status-emergency-border)] px-2 py-0.5 text-xs font-medium text-[var(--status-emergency-ink)]">
                            <AlertTriangle className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                            Urgent symptoms mentioned
                          </span>
                        )}
                      </div>

                      <p className="text-sm sm:text-base font-medium text-[var(--text-primary)] line-clamp-2">
                        {c.english_translation || c.edited_transcript || c.original_transcript}
                      </p>

                      {c.edited_transcript && (
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] line-clamp-1">
                          {c.edited_transcript}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-2">
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        {formatClinicTimestamp(c.created_at)}
                      </span>
                      <ChevronRight
                        className="h-4 w-4 text-[var(--text-muted)] group-hover:text-[var(--brand-primary)] transition-colors"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
