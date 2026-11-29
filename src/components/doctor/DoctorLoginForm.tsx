"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Stethoscope } from "lucide-react";
import { DemoModeBanner } from "@/components/DemoModeBanner";

interface DoctorLoginFormProps {
  isDemoMode: boolean;
  demoEmail?: string;
  demoPassword?: string;
}

export function DoctorLoginForm({
  isDemoMode,
  demoEmail = "",
  demoPassword = "",
}: DoctorLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(isDemoMode ? demoEmail : "");
  const [password, setPassword] = useState(isDemoMode ? demoPassword : "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/doctor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Sign-in failed.");
        return;
      }
      router.push("/doctor");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col">
      {isDemoMode && <DemoModeBanner />}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
              VaaniDoc Doctor Portal
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Clinician Sign In</h1>
            <p className="text-sm text-[var(--text-muted)]">
              Authorized clinic doctors only. Patient records remain scoped to your clinic.
            </p>
          </div>

          {isDemoMode && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs sm:text-sm text-amber-950 space-y-1">
              <p className="font-semibold">Local Demo Mode Credentials</p>
              <p>
                Email: <code className="font-mono-id">{demoEmail}</code>
                <br />
                Password: <code className="font-mono-id">{demoPassword}</code>
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-900">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="doc-email" className="block text-sm font-medium text-slate-700 mb-1">
                Clinic Email
              </label>
              <input
                id="doc-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            <div>
              <label htmlFor="doc-password" className="block text-sm font-medium text-slate-700 mb-1">
                Password
              </label>
              <input
                id="doc-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-base focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-teal-500/30"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[48px] rounded-xl bg-[var(--brand-primary)] px-5 py-2.5 text-base font-semibold text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="text-center">
            <Link href="/" className="text-sm font-medium text-[var(--brand-accent)] hover:underline">
              Back to VaaniDoc Home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
