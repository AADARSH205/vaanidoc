import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody } from "@/lib/http/route-errors";

const PreferencesSchema = z.object({
  preferredLanguage: z.enum(["en", "hi", "mr"]),
});

export async function PATCH(req: NextRequest) {
  try {
    enforceRateLimit(req, "doctor:preferences", 30, 60_000);
    const doctor = await requireAuthenticatedDoctor(req);
    const body = PreferencesSchema.parse(await parseJsonBody(req));
    const repo = getIntakeRepository();

    const profile = await repo.updateDoctorLanguage(doctor.user_id, body.preferredLanguage);
    await repo.appendAuditLog({
      consultation_id: null,
      actor_type: "doctor",
      actor_id: doctor.user_id,
      action: "doctor_updated_preferred_language",
      metadata: { preferred_language: body.preferredLanguage },
    });

    return NextResponse.json({ profile });
  } catch (err) {
    return handleRouteError(err);
  }
}
