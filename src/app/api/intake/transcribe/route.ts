import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { transcribeAudioFallback } from "@/lib/ai/gemini-intake";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError, requirePatientTokenHash } from "@/lib/http/route-errors";

const TranscribeSchema = z.object({
  audioBase64: z.string().min(8, "Audio recording cannot be empty."),
  mimeType: z.string().min(3).default("audio/wav"),
  patientLanguage: z.enum(["mr", "hi"]),
});

export async function POST(req: NextRequest) {
  try {
    const tokenHash = requirePatientTokenHash(req);
    const repo = getIntakeRepository();
    const draft = await repo.findDraftByTokenHash(tokenHash);
    if (!draft) {
      return NextResponse.json({ error: "Active draft session required." }, { status: 401 });
    }

    const body = TranscribeSchema.parse(await req.json());
    const result = await transcribeAudioFallback(
      body.audioBase64,
      body.mimeType,
      body.patientLanguage
    );

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
