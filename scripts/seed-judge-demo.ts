import { createClient } from "@supabase/supabase-js";
import { JUDGE_DEMO_CODE_PREFIX } from "@/lib/db/demo-seed-data";
import { normalizeEnvValue } from "@/lib/env";
import { seedClinicConsultations } from "./lib/seed-clinic-consultations";

const JUDGE_CLINIC_ID = "judge-demo-clinic";
const JUDGE_CLINIC_NAME = "VaaniDoc Judge Demo Clinic";
const JUDGE_DOCTOR_NAME = "Judge Demo Clinician";
const DEFAULT_PRIMARY_CLINIC_ID = "default-clinic";
const DEFAULT_PRIMARY_EMAIL = "doctor@vaanidoc.local";

/**
 * Idempotent seed for the fixed judge-only clinic.
 *
 * Isolation guarantees:
 * - Requires an explicit JUDGE_DOCTOR_EMAIL different from the seeded primary clinician.
 * - Refuses to run if the primary clinic has been configured as judge-demo-clinic.
 * - Refuses the clinic if it contains any non-JDG consultation.
 * - Refuses to move an existing doctor profile out of another clinic.
 *
 * Safe to rerun: the judge password is reset to the env value, clinic/profile rows are
 * upserted, and JDG- consultations are upserted by consultation_code.
 */
async function seedJudgeDemo() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }

  const email = normalizeEnvValue(process.env.JUDGE_DOCTOR_EMAIL);
  const password = normalizeEnvValue(process.env.JUDGE_DOCTOR_PASSWORD);
  if (!email || !password) {
    throw new Error("Set JUDGE_DOCTOR_EMAIL and JUDGE_DOCTOR_PASSWORD before seeding.");
  }
  const judgeEmail = email;
  if (password.length < 6) {
    throw new Error("JUDGE_DOCTOR_PASSWORD must be at least 6 characters.");
  }

  const primaryClinicId = process.env.SEED_CLINIC_ID?.trim() || DEFAULT_PRIMARY_CLINIC_ID;
  const primaryEmail = (
    process.env.SEED_DOCTOR_EMAIL?.trim() || DEFAULT_PRIMARY_EMAIL
  ).toLowerCase();

  if (JUDGE_CLINIC_ID === primaryClinicId) {
    throw new Error("SEED_CLINIC_ID cannot be judge-demo-clinic; the judge clinic must stay isolated.");
  }
  if (judgeEmail.toLowerCase() === primaryEmail) {
    throw new Error(
      "JUDGE_DOCTOR_EMAIL must be a dedicated judge account, not the primary clinician email."
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Never seed into a clinic that already holds real/non-judge consultations.
  const { count: nonJudgeCount, error: existingError } = await admin
    .from("consultations")
    .select("id", { count: "exact", head: true })
    .eq("clinic_id", JUDGE_CLINIC_ID)
    .not("consultation_code", "like", `${JUDGE_DEMO_CODE_PREFIX}%`);
  if (existingError) {
    throw new Error(`Failed checking judge clinic data: ${existingError.message}`);
  }
  if (nonJudgeCount) {
    throw new Error(
      `Refusing to use clinic ${JUDGE_CLINIC_ID}: it already contains ${nonJudgeCount} non-judge consultation(s).`
    );
  }

  const { error: clinicError } = await admin
    .from("clinics")
    .upsert({ id: JUDGE_CLINIC_ID, name: JUDGE_CLINIC_NAME });
  if (clinicError) {
    throw new Error(`Failed upserting judge clinic: ${clinicError.message}`);
  }

  const existingUserId = await findExistingUserId();
  let doctorUserId: string;
  if (existingUserId) {
    const { data: profile, error: profileLookupError } = await admin
      .from("doctor_profiles")
      .select("clinic_id")
      .eq("user_id", existingUserId)
      .maybeSingle();
    if (profileLookupError) {
      throw new Error(`Failed reading judge profile: ${profileLookupError.message}`);
    }
    if (profile && profile.clinic_id !== JUDGE_CLINIC_ID) {
      throw new Error(
        `Refusing to move ${email} from clinic ${profile.clinic_id} into ${JUDGE_CLINIC_ID}. Use a dedicated judge email.`
      );
    }

    const { error: passwordError } = await admin.auth.admin.updateUserById(existingUserId, {
      password,
      email_confirm: true,
    });
    if (passwordError) {
      throw new Error(`Failed updating judge password: ${passwordError.message}`);
    }
    doctorUserId = existingUserId;
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new Error(`Failed creating judge auth user: ${error?.message ?? "no user returned"}`);
    }
    doctorUserId = data.user.id;
  }

  const { error: profileError } = await admin.from("doctor_profiles").upsert({
    user_id: doctorUserId,
    clinic_id: JUDGE_CLINIC_ID,
    full_name: JUDGE_DOCTOR_NAME,
    preferred_language: "en",
  });
  if (profileError) {
    throw new Error(`Failed upserting judge profile: ${profileError.message}`);
  }

  const seeded = await seedClinicConsultations({
    admin,
    clinicId: JUDGE_CLINIC_ID,
    doctorUserId,
    conflictTarget: "consultation_code",
    identity: (consultation) => {
      const suffix = consultation.consultation_code.replace(/^VD-/, "");
      const consultationCode = `${JUDGE_DEMO_CODE_PREFIX}${suffix}`;
      return {
        consultation_code: consultationCode,
        idempotency_key: `judge-${consultationCode}`,
        session_token_hash: `judge-seeded-${suffix.toLowerCase()}`,
      };
    },
  });

  console.log(`Judge clinic: ${JUDGE_CLINIC_ID} (${JUDGE_CLINIC_NAME})`);
  console.log(`Judge account: ${email} (${doctorUserId})`);
  console.log(`Synthetic consultations seeded: ${seeded}`);
  console.log("Judge login now resolves only to this clinic; the primary queue is untouched.");

  await verifyJudgeSignIn(email, password);

  async function findExistingUserId(): Promise<string | null> {
    for (let page = 1; page <= 25; page++) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
      if (error) {
        throw new Error(`Failed listing auth users: ${error.message}`);
      }
      const match = data.users.find(
        (user) => user.email?.toLowerCase() === judgeEmail.toLowerCase()
      );
      if (match) return match.id;
      if (data.users.length < 200) return null;
    }
    throw new Error("Auth user lookup exceeded 5,000 users; verify the account in Supabase.");
  }
}

/**
 * Proves the credentials actually work before a demo depends on them. A seeded user
 * with an unconfirmed email, a rejected password, or a disabled provider signs in
 * with an error even though every database row exists.
 */
async function verifyJudgeSignIn(email: string, password: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    console.log("Sign-in verification skipped: NEXT_PUBLIC_SUPABASE_ANON_KEY is not set.");
    return;
  }

  const anon = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { error } = await anon.auth.signInWithPassword({ email, password });
  if (error) {
    throw new Error(
      `Seeded, but judge sign-in still fails (${error.code ?? error.status ?? "error"}): ${error.message}. ` +
        "If this deployment reads a different JUDGE_DOCTOR_PASSWORD, update it in Vercel and redeploy."
    );
  }
  await anon.auth.signOut();
  console.log("Verified: judge sign-in succeeds with these credentials.");
}

seedJudgeDemo().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
