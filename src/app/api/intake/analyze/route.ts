import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { APPROVED_QUESTION_IDS, getQuestionById } from "@/lib/clinical/question-bank";
import { recomputeAndPersistIntake } from "@/lib/ai/intake-coordinator";
import { getIntakeRepository } from "@/lib/db/repository";
import { handleRouteError, requirePatientTokenHash } from "@/lib/http/route-errors";
import type { QuestionId } from "@/lib/clinical/types";

const AnalyzeSchema = z
  .object({
    consultationId: z.string().uuid(),
    transcript: z.string().min(1).max(4000).optional(),
    answer: z
      .object({
        questionId: z.enum(APPROVED_QUESTION_IDS as [QuestionId, ...QuestionId[]]),
        answerText: z.string().max(2000),
        answerStatus: z.enum(["reported", "no", "unknown", "not_reported"]).optional(),
      })
      .optional(),
  })
  .refine((v) => Boolean(v.transcript?.trim() || v.answer), {
    message: "Provide either transcript or answer.",
  });

export async function POST(req: NextRequest) {
  try {
    const tokenHash = requirePatientTokenHash(req);
    const body = AnalyzeSchema.parse(await req.json());
    const repo = getIntakeRepository();

    let detail = await repo.findByIdForPatient(body.consultationId, tokenHash);

    if (body.transcript?.trim()) {
      detail = await repo.saveInitialTranscript(
        body.consultationId,
        tokenHash,
        body.transcript.trim()
      );
    }

    if (body.answer) {
      const q = getQuestionById(body.answer.questionId);
      const text = body.answer.answerText.trim();
      const status = body.answer.answerStatus ?? (text ? "reported" : "not_reported");
      detail = await repo.upsertAnswer(body.consultationId, tokenHash, {
        questionId: body.answer.questionId,
        questionTextPatientLang: q.prompts[detail.patient_language],
        questionTextEn: q.prompts.en,
        answerStatus: status,
        answerText: text,
        englishTranslation: text,
        uncertain: status === "unknown",
        uncertaintyReason: status === "unknown" ? "Patient reported Unknown" : null,
      });
    }

    const result = await recomputeAndPersistIntake(repo, detail, tokenHash);
    return NextResponse.json(result);
  } catch (err) {
    return handleRouteError(err);
  }
}
