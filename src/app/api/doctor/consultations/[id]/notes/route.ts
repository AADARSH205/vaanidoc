import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError } from "@/lib/http/route-errors";

const NoteSchema = z.object({
  noteText: z.string().min(1, "Clinical note cannot be empty.").max(4000),
  markReviewed: z.boolean().default(true),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const doctor = await requireAuthenticatedDoctor(req);
    const { id } = await context.params;
    const body = NoteSchema.parse(await req.json());

    const repo = getIntakeRepository();
    const detail = await repo.addDoctorNote(
      id,
      doctor.clinic_id,
      doctor.user_id,
      doctor.full_name,
      body.noteText.trim(),
      body.markReviewed
    );

    return NextResponse.json({ detail });
  } catch (err) {
    return handleRouteError(err);
  }
}
