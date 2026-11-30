"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Sparkles } from "lucide-react";
import { DemoModeBanner } from "@/components/DemoModeBanner";
import { BrandMark } from "@/components/BrandMark";

interface DoctorLoginFormProps {
  isDemoMode: boolean;
  judgeLoginEnabled?: boolean;
  demoEmail?: string;
  demoPassword?: string;
}

export function DoctorLoginForm({
  isDemoMode,
  judgeLoginEnabled = false,
  demoEmail = "",
  demoPassword = "",
}: DoctorLoginFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(isDemoMode ? demoEmail : "");
  const [password, setPassword] = useState(isDemoMode ? demoPassword : "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function completeLogin(res: Response) {
    const json = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setError(json.error || "Sign-in failed");
      return;
    }
    router.push("/doctor");
    router.refresh();
  }

  async function performLogin(loginEmail: string, loginPassword: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/doctor/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      await completeLogin(res);
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await performLogin(email, password);
  }

  async function handleJudgeAccess() {
    // Credentials are resolved server-side; the browser never receives them.
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/doctor/judge-login", { method: "POST" });
      await completeLogin(res);
    } catch {
      setError("Network error while opening the judge clinic");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)]">
      {isDemoMode && <DemoModeBanner />}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[0_2px_12px_rgba(17,24,39,0.04)] space-y-6 animate-enter">
          <div className="space-y-3">
            <Link href="/" className="inline-block rounded-lg">
              <BrandMark size="sm" />
            </Link>
            <div>
              <h1 className="text-2xl font-semibold text-[var(--text-primary)]">Doctor sign in</h1>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                Authorized clinic staff only. Consultations remain scoped to your clinic.
              </p>
            </div>
          </div>

          {isDemoMode && (
            <div className="rounded-xl border border-[var(--status-uncertain-border)] bg-[var(--status-uncertain-bg)] p-3.5 text-xs sm:text-sm text-[var(--status-uncertain-ink)] space-y-1">
              <p className="font-semibold">Local preview credentials</p>
              <p>
                Email: <code className="font-mono-id">{demoEmail}</code>
                <br />
                Password: <code className="font-mono-id">{demoPassword}</code>
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl border border-[var(--status-emergency-border)] bg-[var(--status-emergency-bg)] px-4 py-3 text-sm text-[var(--status-emergency-ink)]">
              {error}
            </div>
          )}

          {judgeLoginEnabled && (
            <button
              id="judge-access"
              type="button"
              onClick={handleJudgeAccess}
              disabled={loading}
              className="w-full scroll-mt-24 min-h-[46px] rounded-[10px] border border-[var(--brand-tint-border)] bg-[var(--brand-tint)] px-5 py-2.5 text-base font-medium text-[var(--brand-accent-ink)] hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-opacity"
            >
              <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {loading ? "Opening demo clinic…" : "Judge / Demo 1-click access"}
            </button>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="doc-email" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Clinic email
              </label>
              <input
                id="doc-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
              />
            </div>

            <div>
              <label htmlFor="doc-password" className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">
                Password
              </label>
              <input
                id="doc-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-[10px] border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-base text-[var(--text-primary)] focus:border-[var(--brand-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-tint)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[46px] rounded-[10px] bg-[var(--brand-primary)] px-5 py-2.5 text-base font-medium text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <Lock className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              {loading ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <div className="text-center pt-1">
            <Link href="/" className="text-sm font-medium text-[var(--brand-primary)] hover:underline">
              Back to VaaniDoc home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
