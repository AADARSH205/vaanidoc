import { translateDoctorSummary } from "@/lib/ai/gemini-intake";
import type { ConsultationRecord, DoctorLanguage } from "@/lib/clinical/types";
import type { IntakeRepository } from "@/lib/db/repository";

/**
 * Ensures every consultation row in the doctor queue has a localized summary in the doctor's preferred language.
 * Caches missing translations once so repeated switches between EN / HI / MR stay fast.
 */
export async function ensureQueueTranslations(
  repo: IntakeRepository,
  consultations: ConsultationRecord[],
  targetLang: DoctorLanguage
): Promise<ConsultationRecord[]> {
  return Promise.all(
    consultations.map(async (c) => {
      if (c.translated_summaries?.[targetLang]?.narrative) {
        return c;
      }

      const sourceText = c.edited_transcript || c.original_transcript;
      if (!sourceText.trim()) {
        return c;
      }

      try {
        const localized = await translateDoctorSummary(
          c.structured_summary,
          targetLang === "en" && c.english_translation ? c.english_translation : sourceText,
          targetLang
        );
        await repo.cacheTranslatedSummary(c.id, targetLang, localized);
        return {
          ...c,
          translated_summaries: {
            ...c.translated_summaries,
            [targetLang]: localized,
          },
        };
      } catch {
        return c;
      }
    })
  );
}

export function getQueueCardNarrative(
  consultation: ConsultationRecord,
  preferredLanguage: DoctorLanguage
): string {
  const translated = consultation.translated_summaries?.[preferredLanguage]?.narrative;
  if (translated?.trim()) return translated;
  if (preferredLanguage === "en" && consultation.english_translation?.trim()) {
    return consultation.english_translation;
  }
  if (preferredLanguage === consultation.patient_language && consultation.patient_summary?.narrative?.trim()) {
    return consultation.patient_summary.narrative;
  }
  return consultation.edited_transcript || consultation.original_transcript || consultation.english_translation;
}
