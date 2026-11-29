import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody } from "@/lib/http/route-errors";
import { toSafeConsultationDetail } from "@/lib/http/sanitize-response";

const NoteSchema = z.object({
  noteText: z.string().min(1, "Clinical note cannot be empty.").max(4000),
  markReviewed: z.boolean().default(true),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    enforceRateLimit(req, "doctor:notes", 60, 60_000);
    const doctor = await requireAuthenticatedDoctor(req);
    const { id } = await context.params;
    const body = NoteSchema.parse(await parseJsonBody(req));

    const repo = getIntakeRepository();
    const detail = await repo.addDoctorNote(
      id,
      doctor.clinic_id,
      doctor.user_id,
      doctor.full_name,
      body.noteText.trim(),
      body.markReviewed
    );

    return NextResponse.json({ detail: toSafeConsultationDetail(detail) });
  } catch (err) {
    return handleRouteError(err);
  }
}
