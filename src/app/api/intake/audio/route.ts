import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody, requirePatientTokenHash } from "@/lib/http/route-errors";

/**
 * Stores the patient's opening complaint recording against their own draft.
 * Consent is already recorded before intake starts; the clip is deleted with
 * the consultation row (see migration 003).
 */
const IntakeAudioSchema = z.object({
  consultationId: z.string().uuid(),
  audioBase64: z
    .string()
    .min(64, "Audio recording cannot be empty.")
    .max(3_500_000, "Audio recording exceeds the maximum allowed size.")
    .regex(/^[A-Za-z0-9+/=\s]+$/, "Audio payload must be valid base64."),
  mimeType: z
    .string()
    .regex(/^audio\/(wav|x-wav|webm|ogg|mp4|mpeg)(;\s*codecs=[^;]+)?$/i, "Unsupported audio MIME type.")
    .default("audio/wav"),
  durationMs: z.number().int().min(0).max(180_000).default(0),
});

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "intake:audio", 20, 60_000);
    const tokenHash = requirePatientTokenHash(req);
    const body = IntakeAudioSchema.parse(await parseJsonBody(req));

    await getIntakeRepository().saveIntakeAudio(body.consultationId, tokenHash, {
      audioBase64: body.audioBase64.replace(/\s+/g, ""),
      mimeType: body.mimeType,
      durationMs: body.durationMs,
    });

    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return handleRouteError(err);
  }
}
