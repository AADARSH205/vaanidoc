import { notFound, redirect } from "next/navigation";
import { translateDoctorSummary } from "@/lib/ai/gemini-intake";
import { DoctorUnauthorizedError, requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { getRuntimeMode } from "@/lib/env";
import { toSafeConsultationDetail } from "@/lib/http/sanitize-response";
import { ConsultationDetailView } from "@/components/doctor/ConsultationDetailView";

export const dynamic = "force-dynamic";

interface DoctorConsultationDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function DoctorConsultationDetailPage({
  params,
}: DoctorConsultationDetailPageProps) {
  let doctor;
  try {
    doctor = await requireAuthenticatedDoctor();
  } catch (err) {
    if (err instanceof DoctorUnauthorizedError) {
      redirect("/doctor/login");
    }
    throw err;
  }

  const { id } = await params;
  const repo = getIntakeRepository();
  const detail = await repo.getConsultationDetailForDoctor(id, doctor.clinic_id);
  if (!detail) notFound();

  let preferredSummary = detail.translated_summaries[doctor.preferred_language];
  if (!preferredSummary) {
    preferredSummary = await translateDoctorSummary(
      detail.structured_summary,
      detail.edited_transcript || detail.original_transcript,
      doctor.preferred_language
    );
    await repo.cacheTranslatedSummary(detail.id, doctor.preferred_language, preferredSummary);
  }

  await repo.appendAuditLog({
    consultation_id: detail.id,
    actor_type: "doctor",
    actor_id: doctor.user_id,
    action: "doctor_viewed_consultation",
    metadata: { language: doctor.preferred_language },
  });

  return (
    <ConsultationDetailView
      initialDoctor={doctor}
      initialDetail={toSafeConsultationDetail(detail)}
      initialPreferredSummary={preferredSummary}
      isDemoMode={getRuntimeMode().isDemoMode}
    />
  );
}
