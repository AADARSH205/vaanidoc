import { createClient } from "@supabase/supabase-js";

async function seedDoctor() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const email = process.env.SEED_DOCTOR_EMAIL || "doctor@vaanidoc.local";
  const password = process.env.SEED_DOCTOR_PASSWORD || "vaanidoc-demo-pass";
  const fullName = process.env.SEED_DOCTOR_NAME || "Dr. Ananya Kulkarni";
  const clinicId = process.env.SEED_CLINIC_ID || "default-clinic";

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  await admin.from("clinics").upsert({ id: clinicId, name: "VaaniDoc Outpatient Clinic" });

  const { data: listData } = await admin.auth.admin.listUsers();
  const existing = listData?.users.find((u) => u.email === email);

  let userId = existing?.id;
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new Error(`Failed creating doctor auth user: ${error?.message}`);
    }
    userId = data.user.id;
  }

  const { error: profileError } = await admin.from("doctor_profiles").upsert({
    user_id: userId,
    clinic_id: clinicId,
    full_name: fullName,
    preferred_language: "en",
  });

  if (profileError) {
    throw new Error(`Failed upserting doctor_profiles: ${profileError.message}`);
  }

  console.log(`Seeded doctor account ${email} (${userId}) for clinic ${clinicId}.`);
}

seedDoctor().catch((err) => {
  console.error(err);
  process.exit(1);
});
