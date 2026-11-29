import { describe, expect, it } from "vitest";
import { dynamic as homeDynamic } from "@/app/page";
import { dynamic as doctorLoginDynamic } from "@/app/doctor/login/page";

describe("dynamic rendering enforcement for env-dependent pages", () => {
  it("forces dynamic rendering on HomePage and DoctorLoginPage so Demo Mode secrets/banners never bake into static HTML", () => {
    expect(homeDynamic).toBe("force-dynamic");
    expect(doctorLoginDynamic).toBe("force-dynamic");
  });
});
