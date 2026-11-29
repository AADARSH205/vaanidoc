import { analyzeIntakeTurn } from "@/lib/ai/gemini-intake";
import { getQuestionById } from "@/lib/clinical/question-bank";
import type { ConsultationDetail, QuestionId } from "@/lib/clinical/types";
import type { IntakeRepository } from "@/lib/db/repository";

export interface FormattedNextQuestion {
  id: QuestionId;
  topicLabel: string;
  promptPatientLang: string;
  promptEn: string;
}

export async function recomputeAndPersistIntake(
  repo: IntakeRepository,
  consultation: ConsultationDetail,
  tokenHash: string
): Promise<{ detail: ConsultationDetail; nextQuestion: FormattedNextQuestion | null }> {
  const analysis = await analyzeIntakeTurn({
    patientLanguage: consultation.patient_language,
    transcript: consultation.edited_transcript,
    answers: consultation.answers.map((a) => ({
      questionId: a.question_id,
      answerText: a.edited_answer,
      answerStatus: a.answer_status,
    })),
  });

  const updated = await repo.updateSummaryAndFlags(consultation.id, tokenHash, {
    englishTranslation: analysis.englishTranslation,
    uncertainSegments: analysis.uncertainSegments,
    emergencyFlagDetected: analysis.emergencyRedFlag,
    structuredSummary: analysis.structuredSummary,
    localizedSummary: analysis.localizedPatientSummary,
  });

  let nextQuestion: FormattedNextQuestion | null = null;
  if (analysis.nextQuestionId) {
    const q = getQuestionById(analysis.nextQuestionId);
    nextQuestion = {
      id: q.id,
      topicLabel: q.topicLabel[consultation.patient_language],
      promptPatientLang: q.prompts[consultation.patient_language],
      promptEn: q.prompts.en,
    };
  }

  return { detail: updated, nextQuestion };
}
