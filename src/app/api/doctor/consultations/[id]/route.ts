import { NextResponse, type NextRequest } from "next/server";
import { translateDoctorSummary } from "@/lib/ai/gemini-intake";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError } from "@/lib/http/route-errors";
import { toSafeConsultationDetail } from "@/lib/http/sanitize-response";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const doctor = await requireAuthenticatedDoctor(req);
    const { id } = await context.params;
    const repo = getIntakeRepository();

    const detail = await repo.getConsultationDetailForDoctor(id, doctor.clinic_id);
    if (!detail) {
      return NextResponse.json({ error: "Consultation not found." }, { status: 404 });
    }

    let preferredSummary = detail.translated_summaries[doctor.preferred_language];
    if (!preferredSummary) {
      preferredSummary = await translateDoctorSummary(
        detail.structured_summary,
        detail.edited_transcript || detail.original_transcript,
        doctor.preferred_language
      );
      await repo.cacheTranslatedSummary(detail.id, doctor.preferred_language, preferredSummary);
      detail.translated_summaries = {
        ...detail.translated_summaries,
        [doctor.preferred_language]: preferredSummary,
      };
    }

    await repo.appendAuditLog({
      consultation_id: detail.id,
      actor_type: "doctor",
      actor_id: doctor.user_id,
      action: "doctor_viewed_consultation",
      metadata: { language: doctor.preferred_language },
    });

    return NextResponse.json({
      doctor,
      detail: toSafeConsultationDetail(detail),
      preferredSummary,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
