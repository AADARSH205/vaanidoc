import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { synthesizeSummarySpeech } from "@/lib/ai/gemini-intake";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody, requirePatientTokenHash } from "@/lib/http/route-errors";

const TtsSchema = z.object({
  consultationId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "intake:tts", 30, 60_000);
    const tokenHash = requirePatientTokenHash(req);
    const body = TtsSchema.parse(await parseJsonBody(req));
    const repo = getIntakeRepository();

    const detail = await repo.findByIdForPatient(body.consultationId, tokenHash);
    const summaryText =
      detail.patient_summary?.narrative ||
      detail.edited_transcript ||
      detail.original_transcript;

    if (!summaryText.trim()) {
      return NextResponse.json({ error: "No summary text available for speech synthesis." }, { status: 400 });
    }

    const { wavBuffer, mimeType } = await synthesizeSummarySpeech(
      summaryText,
      detail.patient_language
    );

    return new NextResponse(Buffer.from(wavBuffer), {
      status: 200,
      headers: {
        "Content-Type": mimeType,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
