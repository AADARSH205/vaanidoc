import { createClient } from "@supabase/supabase-js";
import { buildDemoSeedConsultations } from "@/lib/db/demo-seed-data";

async function seedDemoConsultations() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const clinicId = process.env.SEED_CLINIC_ID || "default-clinic";
  const doctorEmail = process.env.SEED_DOCTOR_EMAIL || "doctor@vaanidoc.local";

  await admin.from("clinics").upsert({ id: clinicId, name: "VaaniDoc Outpatient Clinic" });

  const { data: usersData } = await admin.auth.admin.listUsers();
  const docUser = usersData?.users.find((u) => u.email === doctorEmail);

  let doctorProfileId: string | null = null;
  if (docUser) {
    const { data: profile } = await admin
      .from("doctor_profiles")
      .select("user_id")
      .eq("user_id", docUser.id)
      .maybeSingle();
    doctorProfileId = profile?.user_id ?? null;
  }

  const seeds = buildDemoSeedConsultations();
  let insertedOrUpdated = 0;

  for (const item of seeds) {
    const { reviewed_by_demo, ...consultation } = item.consultation;
    const consultationId = consultation.id;
    const isReviewed = consultation.status === "reviewed" && Boolean(doctorProfileId);

    const payload = {
      ...consultation,
      status: isReviewed ? "reviewed" : consultation.status === "reviewed" ? "submitted" : consultation.status,
      reviewed_at: isReviewed ? consultation.reviewed_at : null,
      reviewed_by: reviewed_by_demo && doctorProfileId ? doctorProfileId : null,
    };

    let { error: upsertErr } = await admin
      .from("consultations")
      .upsert(payload, { onConflict: "id" });

    if (
      upsertErr &&
      consultation.patient_language === "en" &&
      upsertErr.code === "23514" &&
      upsertErr.message.includes("consultations_patient_language_check")
    ) {
      const retry = await admin.from("consultations").upsert(
        {
          ...payload,
          patient_language: "hi",
          translated_summaries: {
            ...(payload.translated_summaries ?? {}),
            __patient_lang_override: "en",
          },
        },
        { onConflict: "id" }
      );
      upsertErr = retry.error;
    }

    if (upsertErr) {
      throw new Error(`Failed seeding consultation ${consultation.consultation_code}: ${upsertErr.message}`);
    }

    for (const ans of item.answers) {
      const { error: ansErr } = await admin.from("consultation_answers").upsert(
        {
          consultation_id: consultationId,
          ...ans,
          created_at: consultation.created_at,
          updated_at: consultation.updated_at,
        },
        { onConflict: "consultation_id,question_id" }
      );
      if (ansErr) {
        throw new Error(`Failed seeding answer for ${consultation.consultation_code}: ${ansErr.message}`);
      }
    }

    if (item.corrections.length > 0) {
      const { count } = await admin
        .from("correction_history")
        .select("id", { count: "exact", head: true })
        .eq("consultation_id", consultationId);
      if (!count || count === 0) {
        const { error: corrErr } = await admin.from("correction_history").insert(
          item.corrections.map((corr) => ({
            consultation_id: consultationId,
            ...corr,
            created_at: consultation.created_at,
          }))
        );
        if (corrErr) {
          throw new Error(`Failed seeding correction history: ${corrErr.message}`);
        }
      }
    }

    if (item.doctorNoteText && doctorProfileId) {
      const { count: noteCount } = await admin
        .from("doctor_notes")
        .select("id", { count: "exact", head: true })
        .eq("consultation_id", consultationId);
      if (!noteCount || noteCount === 0) {
        const { error: noteErr } = await admin.from("doctor_notes").insert({
          consultation_id: consultationId,
          doctor_user_id: doctorProfileId,
          note_text: item.doctorNoteText,
          created_at: consultation.reviewed_at ?? consultation.updated_at,
        });
        if (noteErr) {
          throw new Error(`Failed seeding doctor note: ${noteErr.message}`);
        }
      }
    }

    insertedOrUpdated += 1;
  }

  console.log(`Seeded ${insertedOrUpdated} realistic demo consultations (with EN/HI/MR summaries) into clinic ${clinicId}.`);
}

seedDemoConsultations().catch((err) => {
  console.error(err);
  process.exit(1);
});
