import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  generateRawToken,
  hashSessionToken,
  setPatientSessionCookie,
} from "@/lib/auth/patient-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody } from "@/lib/http/route-errors";

function getAllowedClinicIds(): Set<string> {
  const configured = process.env.ALLOWED_CLINIC_IDS?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return new Set(["default-clinic", ...(configured ?? [])]);
}

const StartSchema = z.object({
  patientLanguage: z.enum(["mr", "hi", "en"]),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Patient consent is required before starting intake." }),
  }),
  clinicId: z
    .string()
    .min(1)
    .max(64)
    .default("default-clinic")
    .refine((val) => getAllowedClinicIds().has(val), {
      message: "Unsupported clinic identifier.",
    }),
});

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "consultations:start", 30, 60_000);
    const parsed = StartSchema.parse(await parseJsonBody(req));
    const rawToken = generateRawToken();
    const tokenHash = hashSessionToken(rawToken);
    const repo = getIntakeRepository();

    const consultation = await repo.createDraftConsultation({
      clinicId: parsed.clinicId,
      patientLanguage: parsed.patientLanguage,
      consentGiven: parsed.consentGiven,
      sessionTokenHash: tokenHash,
    });

    const res = NextResponse.json(
      {
        consultationId: consultation.id,
        consultationCode: consultation.consultation_code,
        patientLanguage: consultation.patient_language,
        consentTimestamp: consultation.consent_timestamp,
      },
      { status: 201 }
    );
    setPatientSessionCookie(res, rawToken);
    return res;
  } catch (err) {
    return handleRouteError(err);
  }
}
