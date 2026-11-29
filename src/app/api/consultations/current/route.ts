import { NextResponse, type NextRequest } from "next/server";
import { getPatientSessionFromRequest, hashSessionToken } from "@/lib/auth/patient-session";
import { getIntakeRepository } from "@/lib/db/repository";
import { getRuntimeMode } from "@/lib/env";
import { handleRouteError } from "@/lib/http/route-errors";
import { toSafeConsultationDetail } from "@/lib/http/sanitize-response";
import { APPROVED_QUESTION_IDS, getQuestionById } from "@/lib/clinical/question-bank";

export async function GET(req: NextRequest) {
  try {
    const mode = getRuntimeMode();
    const rawToken = getPatientSessionFromRequest(req);
    if (!rawToken) {
      return NextResponse.json({ activeDraft: null, isDemoMode: mode.isDemoMode });
    }

    const repo = getIntakeRepository();
    const draft = await repo.findDraftByTokenHash(hashSessionToken(rawToken));
    if (!draft) {
      return NextResponse.json({ activeDraft: null, isDemoMode: mode.isDemoMode });
    }

    const answeredIds = new Set(draft.answers.map((a) => a.question_id));
    const nextId =
      draft.answers.length < 5
        ? APPROVED_QUESTION_IDS.find(
            (id) => !answeredIds.has(id) && draft.structured_summary[id]?.status === "not_reported"
          ) ?? null
        : null;
    const nextQuestion = nextId
      ? {
          id: nextId,
          topicLabel: getQuestionById(nextId).topicLabel[draft.patient_language],
          promptPatientLang: getQuestionById(nextId).prompts[draft.patient_language],
          promptEn: getQuestionById(nextId).prompts.en,
        }
      : null;

    return NextResponse.json({
      activeDraft: toSafeConsultationDetail(draft),
      nextQuestion,
      isDemoMode: mode.isDemoMode,
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
