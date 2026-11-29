import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { transcribeAudioFallback } from "@/lib/ai/gemini-intake";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody, requirePatientTokenHash } from "@/lib/http/route-errors";

const TranscribeSchema = z.object({
  audioBase64: z
    .string()
    .min(8, "Audio recording cannot be empty.")
    .max(10_000_000, "Audio recording exceeds maximum allowed size.")
    .regex(/^[A-Za-z0-9+/=\s]+$/, "Audio payload must be valid base64."),
  mimeType: z
    .string()
    .regex(/^audio\/(wav|x-wav|webm|ogg|mp4|mpeg)(;\s*codecs=[^;]+)?$/i, "Unsupported audio MIME type.")
    .default("audio/wav"),
  patientLanguage: z.enum(["mr", "hi", "en"]),
});

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "intake:transcribe", 40, 60_000);
    const tokenHash = requirePatientTokenHash(req);
    const repo = getIntakeRepository();
    const draft = await repo.findDraftByTokenHash(tokenHash);
    if (!draft) {
      return NextResponse.json({ error: "Active draft session required." }, { status: 401 });
    }

    const body = TranscribeSchema.parse(await parseJsonBody(req));
    const result = await transcribeAudioFallback(
      body.audioBase64.replace(/\s+/g, ""),
      body.mimeType,
      body.patientLanguage
    );

    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
