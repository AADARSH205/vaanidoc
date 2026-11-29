import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { synthesizeSummarySpeech } from "@/lib/ai/gemini-intake";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError, requirePatientTokenHash } from "@/lib/http/route-errors";

const TtsSchema = z.object({
  consultationId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    const tokenHash = requirePatientTokenHash(req);
    const body = TtsSchema.parse(await req.json());
    const repo = getIntakeRepository();

    const detail = await repo.findByIdForPatient(body.consultationId, tokenHash);
    const summaryText =
      detail.translated_summaries[detail.patient_language]?.narrative ||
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
