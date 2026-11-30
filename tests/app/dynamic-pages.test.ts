import { afterEach, describe, expect, it } from "vitest";
import { dynamic as homeDynamic, default as HomePage } from "@/app/page";
import { dynamic as doctorLoginDynamic } from "@/app/doctor/login/page";

describe("dynamic rendering enforcement for env-dependent pages", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("forces dynamic rendering on HomePage and DoctorLoginPage so Demo Mode secrets/banners never bake into static HTML", () => {
    expect(homeDynamic).toBe("force-dynamic");
    expect(doctorLoginDynamic).toBe("force-dynamic");
  });

  it("surfaces the landing-page judge entry only when judge access is fully configured", () => {
    process.env.GEMINI_API_KEY = "live-key";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon-key";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-key";
    delete process.env.ENABLE_JUDGE_LOGIN;
    delete process.env.JUDGE_DOCTOR_EMAIL;
    delete process.env.JUDGE_DOCTOR_PASSWORD;

    expect(HomePage().props.judgeLoginEnabled).toBe(false);

    process.env.ENABLE_JUDGE_LOGIN = "true";
    process.env.JUDGE_DOCTOR_EMAIL = "judge@vaanidoc.com";
    process.env.JUDGE_DOCTOR_PASSWORD = "judge-pass";
    expect(HomePage().props.judgeLoginEnabled).toBe(true);
  });
});
