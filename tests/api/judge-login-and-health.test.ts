import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST as judgeLoginPost } from "@/app/api/doctor/judge-login/route";
import { GET as geminiHealthGet } from "@/app/api/health/gemini/route";
import DoctorLoginPage from "@/app/doctor/login/page";
import { InMemoryDemoRepository } from "@/lib/db/repository";
import { resetRateLimiterForTests } from "@/lib/http/rate-limit";
import { GEMINI_HEALTHCHECK_MODELS } from "@/lib/ai/gemini-models";

const LIVE_ENV = {
  GEMINI_API_KEY: "live-gemini-key",
  NEXT_PUBLIC_SUPABASE_URL: "https://example.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
  SUPABASE_SERVICE_ROLE_KEY: "service-key",
};

function setLiveEnv() {
  Object.assign(process.env, LIVE_ENV);
}

function clearJudgeEnv() {
  delete process.env.ENABLE_JUDGE_LOGIN;
  delete process.env.JUDGE_DOCTOR_EMAIL;
  delete process.env.JUDGE_DOCTOR_PASSWORD;
}

function cookieHeader(res: Response): string {
  return (res.headers.get("set-cookie") ?? "").split(";")[0];
}

describe("judge login and Gemini healthcheck", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    resetRateLimiterForTests();
    const g = globalThis as unknown as { __vaanidocDemoRepo?: InMemoryDemoRepository };
    g.__vaanidocDemoRepo = new InMemoryDemoRepository();
    delete process.env.GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    clearJudgeEnv();
  });

  afterEach(() => {
    resetRateLimiterForTests();
    vi.unstubAllGlobals();
    process.env = { ...origEnv };
  });

  it("demo mode judge login issues the signed cookie without returning credentials", async () => {
    const res = await judgeLoginPost(
      new NextRequest("http://localhost/api/doctor/judge-login", { method: "POST" })
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.demoMode).toBe(true);
    expect(body.profile.user_id).toBeTruthy();
    expect(cookieHeader(res)).toContain("vaanidoc_demo_doctor=");
    expect(JSON.stringify(body)).not.toContain("vaanidoc-demo-pass");
  });

  it("rejects cross-origin judge login", async () => {
    const res = await judgeLoginPost(
      new NextRequest("http://localhost/api/doctor/judge-login", {
        method: "POST",
        headers: { origin: "https://evil.example" },
      })
    );
    expect(res.status).toBe(403);
  });

  it("live mode stays locked until the env flag and judge credentials are both present", async () => {
    setLiveEnv();

    const disabled = await judgeLoginPost(
      new NextRequest("http://localhost/", { method: "POST" })
    );
    expect(disabled.status).toBe(403);

    process.env.ENABLE_JUDGE_LOGIN = "true";
    const missingCredentials = await judgeLoginPost(
      new NextRequest("http://localhost/", { method: "POST" })
    );
    expect(missingCredentials.status).toBe(503);
  });

  it("live login page exposes only the button flag, never judge credentials", () => {
    setLiveEnv();
    process.env.ENABLE_JUDGE_LOGIN = "true";
    process.env.JUDGE_DOCTOR_EMAIL = "judge@vaanidoc.com";
    process.env.JUDGE_DOCTOR_PASSWORD = "super-secret-judge-pass";

    const element = DoctorLoginPage();
    expect(element.props.judgeLoginEnabled).toBe(true);
    expect(element.props.demoEmail).toBeUndefined();
    expect(element.props.demoPassword).toBeUndefined();
    expect(JSON.stringify(element.props)).not.toContain("super-secret-judge-pass");
  });

  it("live login page hides judge access when the flag is off or credentials are missing", () => {
    setLiveEnv();
    expect(DoctorLoginPage().props.judgeLoginEnabled).toBe(false);

    process.env.ENABLE_JUDGE_LOGIN = "true";
    expect(DoctorLoginPage().props.judgeLoginEnabled).toBe(false);
  });

  it("healthcheck reports 503 with every expected model when the Gemini key is absent", async () => {
    const res = await geminiHealthGet(new NextRequest("http://localhost/api/health/gemini"));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.configured).toBe(false);
    expect(body.models.map((m: { model: string }) => m.model)).toEqual(
      GEMINI_HEALTHCHECK_MODELS.map((m) => m.model)
    );
    expect(body.models.every((m: { error: string }) => m.error === "not_configured")).toBe(true);
  });

  it("healthcheck returns 200 when all model IDs resolve, without leaking the API key", async () => {
    process.env.GEMINI_API_KEY = "secret-key-123";
    const fetchMock = vi.fn(async () => new Response("{}", { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);

    const res = await geminiHealthGet(new NextRequest("http://localhost/api/health/gemini"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.models).toHaveLength(GEMINI_HEALTHCHECK_MODELS.length);
    expect(fetchMock).toHaveBeenCalledTimes(GEMINI_HEALTHCHECK_MODELS.length);
    expect(JSON.stringify(body)).not.toContain("secret-key-123");

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/v1beta/models/");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("secret-key-123");
  });

  it("healthcheck reports the failing model and 503 when an ID does not exist", async () => {
    process.env.GEMINI_API_KEY = "secret-key-123";
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      return url.includes("gemini-3.5-flash-lite")
        ? new Response('{"error":{"code":404}}', { status: 404 })
        : new Response("{}", { status: 200 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = await geminiHealthGet(new NextRequest("http://localhost/api/health/gemini"));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.ok).toBe(false);
    const failed = body.models.find((m: { model: string; ok: boolean }) => !m.ok);
    expect(failed.model).toBe("gemini-3.5-flash-lite");
    expect(failed.error).toBe("model_not_found");
  });
});
