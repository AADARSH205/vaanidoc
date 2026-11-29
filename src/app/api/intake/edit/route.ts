import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { APPROVED_QUESTION_IDS } from "@/lib/clinical/question-bank";
import { recomputeAndPersistIntake } from "@/lib/ai/intake-coordinator";
import { getIntakeRepository } from "@/lib/db/repository";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleRouteError, parseJsonBody, requirePatientTokenHash } from "@/lib/http/route-errors";
import { toSafeConsultationDetail } from "@/lib/http/sanitize-response";

const EditSchema = z
  .object({
    consultationId: z.string().uuid(),
    targetType: z.enum(["transcript", "answer"]),
    targetKey: z.string().min(1).max(64),
    newText: z.string().min(1).max(4000),
    editSource: z.enum(["text", "voice"]).default("text"),
  })
  .refine(
    (v) =>
      (v.targetType === "transcript" && v.targetKey === "main_transcript") ||
      (v.targetType === "answer" && (APPROVED_QUESTION_IDS as readonly string[]).includes(v.targetKey)),
    {
      message: "Invalid correction targetKey for targetType.",
      path: ["targetKey"],
    }
  );

export async function POST(req: NextRequest) {
  try {
    enforceRateLimit(req, "intake:edit", 60, 60_000);
    const tokenHash = requirePatientTokenHash(req);
    const body = EditSchema.parse(await parseJsonBody(req));
    const repo = getIntakeRepository();

    const updated = await repo.applyCorrection(body.consultationId, tokenHash, {
      targetType: body.targetType,
      targetKey: body.targetKey,
      newText: body.newText.trim(),
      editSource: body.editSource,
    });

    const result = await recomputeAndPersistIntake(repo, updated, tokenHash);
    return NextResponse.json({
      detail: toSafeConsultationDetail(result.detail),
      nextQuestion: result.nextQuestion,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
