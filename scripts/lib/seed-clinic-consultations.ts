import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildDemoSeedConsultations,
  type DemoConsultationSeed,
} from "@/lib/db/demo-seed-data";

export interface ConsultationIdentity {
  consultation_code: string;
  idempotency_key: string | null;
  session_token_hash: string;
}

export interface SeedClinicConsultationsOptions {
  admin: SupabaseClient;
  clinicId: string;
  doctorUserId: string | null;
  conflictTarget: "id" | "consultation_code";
  identity: (seed: DemoConsultationSeed["consultation"]) => ConsultationIdentity;
}

/**
 * Upserts the synthetic demo consultations into one clinic.
 *
 * Idempotency comes from `conflictTarget`: the primary demo clinic keeps its fixed
 * UUIDs, while the judge clinic upserts by its unique JDG- consultation code.
 * Answers use (consultation_id, question_id); corrections and notes are only
 * inserted when absent.
 */
export async function seedClinicConsultations({
  admin,
  clinicId,
  doctorUserId,
  conflictTarget,
  identity,
}: SeedClinicConsultationsOptions): Promise<number> {
  const seeds = buildDemoSeedConsultations();
  let seededCount = 0;

  for (const item of seeds) {
    const { reviewed_by_demo, id: seedId, ...consultation } = item.consultation;
    const identityFields = identity(item.consultation);
    const isReviewed = consultation.status === "reviewed" && Boolean(doctorUserId);
    const payload = {
      ...(conflictTarget === "id" ? { id: seedId } : {}),
      ...consultation,
      ...identityFields,
      clinic_id: clinicId,
      status: isReviewed
        ? "reviewed"
        : consultation.status === "reviewed"
          ? "submitted"
          : consultation.status,
      reviewed_at: isReviewed ? consultation.reviewed_at : null,
      reviewed_by: reviewed_by_demo && doctorUserId ? doctorUserId : null,
    };

    let { data: row, error: upsertError } = await admin
      .from("consultations")
      .upsert(payload, { onConflict: conflictTarget })
      .select("id")
      .single();

    if (
      upsertError &&
      consultation.patient_language === "en" &&
      upsertError.code === "23514" &&
      upsertError.message.includes("consultations_patient_language_check")
    ) {
      const retry = await admin
        .from("consultations")
        .upsert(
          {
            ...payload,
            patient_language: "hi",
            translated_summaries: {
              ...(payload.translated_summaries ?? {}),
              __patient_lang_override: "en",
            },
          },
          { onConflict: conflictTarget }
        )
        .select("id")
        .single();
      row = retry.data;
      upsertError = retry.error;
    }

    if (upsertError || !row) {
      throw new Error(
        `Failed seeding consultation ${identityFields.consultation_code}: ${
          upsertError?.message ?? "no row returned"
        }`
      );
    }

    for (const answer of item.answers) {
      const { error: answerError } = await admin.from("consultation_answers").upsert(
        {
          consultation_id: row.id,
          ...answer,
          created_at: consultation.created_at,
          updated_at: consultation.updated_at,
        },
        { onConflict: "consultation_id,question_id" }
      );
      if (answerError) {
        throw new Error(
          `Failed seeding answer for ${identityFields.consultation_code}: ${answerError.message}`
        );
      }
    }

    if (item.corrections.length > 0) {
      const { count } = await admin
        .from("correction_history")
        .select("id", { count: "exact", head: true })
        .eq("consultation_id", row.id);
      if (!count) {
        const { error: correctionError } = await admin.from("correction_history").insert(
          item.corrections.map((correction) => ({
            consultation_id: row.id,
            ...correction,
            created_at: consultation.created_at,
          }))
        );
        if (correctionError) {
          throw new Error(
            `Failed seeding corrections for ${identityFields.consultation_code}: ${correctionError.message}`
          );
        }
      }
    }

    if (item.doctorNoteText && doctorUserId) {
      const { count } = await admin
        .from("doctor_notes")
        .select("id", { count: "exact", head: true })
        .eq("consultation_id", row.id);
      if (!count) {
        const { error: noteError } = await admin.from("doctor_notes").insert({
          consultation_id: row.id,
          doctor_user_id: doctorUserId,
          note_text: item.doctorNoteText,
          created_at: consultation.reviewed_at ?? consultation.updated_at,
        });
        if (noteError) {
          throw new Error(
            `Failed seeding note for ${identityFields.consultation_code}: ${noteError.message}`
          );
        }
      }
    }

    seededCount += 1;
  }

  return seededCount;
}
