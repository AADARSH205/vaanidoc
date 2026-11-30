import { NextResponse, type NextRequest } from "next/server";
import { requireAuthenticatedDoctor } from "@/lib/auth/doctor-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError } from "@/lib/http/route-errors";

/**
 * Streams the patient's stored opening complaint to an authenticated clinician
 * in the same clinic. Never cached: audio is private health information.
 */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const doctor = await requireAuthenticatedDoctor(req);
    const { id } = await context.params;

    const audio = await getIntakeRepository().getConsultationAudio(id, doctor.clinic_id);
    if (!audio) {
      return NextResponse.json({ error: "No voice recording available." }, { status: 404 });
    }

    const bytes = Buffer.from(audio.audioBase64, "base64");
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": audio.mimeType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store",
        "Content-Disposition": `inline; filename="vaanidoc-${id}.wav"`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
