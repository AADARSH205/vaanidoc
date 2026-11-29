"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, LogOut, Search, Stethoscope } from "lucide-react";
import type {
  ConsultationRecord,
  DoctorLanguage,
  DoctorProfileRecord,
} from "@/lib/clinical/types";
import { DemoModeBanner } from "@/components/DemoModeBanner";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingList, setLoadingList] = useState(false);

  async function refreshQueue(nextStatus: "all" | "submitted" | "reviewed", q: string) {
    setLoadingList(true);
    try {
      const params = new URLSearchParams({ status: nextStatus });
      if (q.trim()) params.set("q", q.trim());
      const res = await fetch(`/api/doctor/consultations?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { consultations: ConsultationRecord[] };
        setConsultations(data.consultations);
      }
    } finally {
      setLoadingList(false);
    }
  }

  async function handleLanguageChange(lang: DoctorLanguage) {
    const res = await fetch("/api/doctor/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferredLanguage: lang }),
    });
    if (res.ok) {
      const data = (await res.json()) as { profile: DoctorProfileRecord };
      setDoctor(data.profile);
    }
  }

  async function handleLogout() {
    await fetch("/api/doctor/logout", { method: "POST" });
    router.push("/doctor/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {isDemoMode && <DemoModeBanner />}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-4">
          <div className="flex items-center gap-3">
            <Stethoscope className="h-6 w-6 text-[var(--brand-primary)]" aria-hidden="true" />
            <div>
              <h1 className="text-lg sm:text-xl font-bold text-slate-900">VaaniDoc Clinician Queue</h1>
              <p className="text-xs sm:text-sm text-[var(--text-muted)]">
                {doctor.full_name} • {doctor.clinic_id}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="text-xs font-semibold text-slate-600 flex items-center gap-2">
              Summary Language:
              <select
                value={doctor.preferred_language}
                onChange={(e) => handleLanguageChange(e.target.value as DoctorLanguage)}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-900"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
            {(["all", "submitted", "reviewed"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  void refreshQueue(tab, searchQuery);
                }}
                className={`min-h-[40px] rounded-lg px-4 py-1.5 text-sm font-semibold capitalize cursor-pointer ${
                  statusFilter === tab
                    ? "bg-[var(--brand-primary)] text-white"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab === "all" ? "All" : tab === "submitted" ? "Pending Review" : "Reviewed"}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void refreshQueue(statusFilter, searchQuery);
            }}
            className="flex gap-2 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-72">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID (VD-...) or symptoms"
                className="w-full min-h-[42px] rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-[var(--brand-primary)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="min-h-[42px] rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              Search
            </button>
          </form>
        </div>

        <p className="text-xs text-slate-500">
          Ordered chronologically by submission time. VaaniDoc does not autonomously triage or re-rank patients.
        </p>

        {loadingList ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
            Refreshing submissions...
          </div>
        ) : consultations.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-base text-slate-600">
            No matching submitted consultations yet.
          </div>
        ) : (
          <div className="grid gap-3.5">
            {consultations.map((c) => (
              <Link
                key={c.id}
                href={`/doctor/consultations/${c.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm hover:border-teal-600 transition-colors"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono-id rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-900">
                      {c.consultation_code}
                    </span>
                    <span className="rounded-full bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-semibold text-sky-900">
                      Patient: {c.patient_language === "mr" ? "Marathi" : "Hindi"}
                    </span>
                    {c.status === "reviewed" ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 border border-teal-200 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Reviewed
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        Pending Review
                      </span>
                    )}
                    {c.emergency_flag_detected && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 border border-red-300 px-2.5 py-0.5 text-xs font-bold text-red-800">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Urgent symptoms mentioned (not triaged)
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    {new Date(c.created_at).toLocaleString()}
                  </span>
                </div>

                <p className="text-sm sm:text-base font-medium text-slate-900 line-clamp-2">
                  {c.english_translation || c.edited_transcript || c.original_transcript}
                </p>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
