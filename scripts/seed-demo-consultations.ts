import { createClient } from "@supabase/supabase-js";
import { seedClinicConsultations } from "./lib/seed-clinic-consultations";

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

  const seeded = await seedClinicConsultations({
    admin,
    clinicId,
    doctorUserId: doctorProfileId,
    conflictTarget: "id",
    identity: (consultation) => ({
      consultation_code: consultation.consultation_code,
      idempotency_key: consultation.idempotency_key ?? null,
      session_token_hash: consultation.session_token_hash ?? "seeded-demo-hash",
    }),
  });

  console.log(`Seeded ${seeded} realistic demo consultations (with EN/HI/MR summaries) into clinic ${clinicId}.`);
}

seedDemoConsultations().catch((err) => {
  console.error(err);
  process.exit(1);
});
