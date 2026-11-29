import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  generateRawToken,
  hashSessionToken,
  setPatientSessionCookie,
} from "@/lib/auth/patient-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError } from "@/lib/http/route-errors";

const StartSchema = z.object({
  patientLanguage: z.enum(["mr", "hi"]),
  consentGiven: z.literal(true, {
    errorMap: () => ({ message: "Patient consent is required before starting intake." }),
  }),
  clinicId: z.string().min(1).max(64).default("default-clinic"),
});

export async function POST(req: NextRequest) {
  try {
    const parsed = StartSchema.parse(await req.json());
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
