import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { ensureQueueTranslations } from "@/lib/ai/doctor-queue-translator";
import { getIntakeRepository } from "@/lib/db/repository";
import { getRuntimeMode } from "@/lib/env";
import { handleRouteError } from "@/lib/http/route-errors";
import { toSafeConsultationRecord } from "@/lib/http/sanitize-response";

export async function GET(req: NextRequest) {
  try {
    const doctor = await requireAuthenticatedDoctor(req);
    const { searchParams } = new URL(req.url);
    const rawStatus = searchParams.get("status");
    const status =
      rawStatus === "submitted" || rawStatus === "reviewed" || rawStatus === "all"
        ? rawStatus
        : "all";
    const rawQuery = searchParams.get("q");
    const query = rawQuery ? rawQuery.slice(0, 128) : undefined;

    const repo = getIntakeRepository();
    const rawConsultations = await repo.listConsultationsForDoctor(doctor.clinic_id, {
      status,
      query,
    });
    const consultations = await ensureQueueTranslations(
      repo,
      rawConsultations,
      doctor.preferred_language,
    );

    return NextResponse.json({
      doctor,
      consultations: consultations.map(toSafeConsultationRecord),
      isDemoMode: getRuntimeMode().isDemoMode,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
