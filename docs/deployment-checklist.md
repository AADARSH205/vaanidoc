# VaaniDoc Deployment & Judge Verification Checklist

Target: Vercel production at `https://vaanidoc-lac.vercel.app`

Current Gemini model chain (`src/lib/ai/gemini-models.ts`):

- Analysis: `gemini-3.5-flash-lite` → `gemini-3.6-flash` → `gemini-3.8-flash`
- TTS: `gemini-3.8-flash-tts` → `gemini-3.8-flash-lite-tts`
- Live transcription: `gemini-3.5-transcribe-live`

The healthcheck probes all six IDs. It returns `503` if any fallback is unavailable.

---

## 1. Before deploying

- [ ] Apply Supabase migrations `001_initial_schema.sql`, `002_add_english_patient_language.sql`, and `003_add_consultation_audio.sql`.
  - `003` creates `consultation_audio` and the `consultations.intake_audio_duration_ms` flag. Without it, intakes still work: the upload fails harmlessly client-side and the voice player is simply absent.
- [ ] Create `.env.local` (never commit it) with the **production** Supabase URL, service role key, and judge credentials.
- [ ] Seed the isolated judge clinic twice:
  ```bash
  npm run seed:judge
  npm run seed:judge
  ```
  Both runs must print `Synthetic consultations seeded: 6`.
- [ ] Confirm isolation:
  ```sql
  select clinic_id, count(*) from consultations group by clinic_id;
  select user_id, clinic_id from doctor_profiles;
  ```
  `judge-demo-clinic` should have exactly 6 rows; the primary doctor must remain in `default-clinic`.
- [ ] The Vercel `JUDGE_DOCTOR_PASSWORD` must match the password used by `seed:judge`. Rerun the seed after rotating it.

- [ ] Migration `003` applied: `select intake_audio_duration_ms from consultations limit 1;` succeeds.

## 2. Vercel environment variables (Production)

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Inlined at build time |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Inlined at build time |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only |
| `GEMINI_API_KEY` | Yes | Server-only; healthcheck needs it |
| `ENABLE_JUDGE_LOGIN` | Yes | Exactly `true` |
| `JUDGE_DOCTOR_EMAIL` | Yes | Dedicated judge account |
| `JUDGE_DOCTOR_PASSWORD` | Yes | Must match the seeded account |

Optional: `ALLOWED_CLINIC_IDS` for additional patient-facing clinics; `DEMO_SESSION_SECRET` only if running Demo Mode.

Do **not** set:

- `NEXT_PUBLIC_ENABLE_JUDGE_LOGIN` — the gate is server-only.
- `JUDGE_CLINIC_ID`, `JUDGE_CLINIC_NAME`, `JUDGE_DOCTOR_NAME` — the seed now uses the fixed `judge-demo-clinic`.

Changing env vars requires a new deployment.

## 3. Deploy

- [ ] Add/update all variables in Vercel **before** building.
- [ ] Deploy the current files through your existing Vercel project. From this folder:
  ```bash
  npx vercel link   # choose the existing vaanidoc project, do not create a new one
  npx vercel --prod
  ```

## 4. HTTP verification

```bash
BASE=https://vaanidoc-lac.vercel.app
curl -s "$BASE/api/consultations/current"; echo
curl -s "$BASE/" | grep -c 'Hackathon judges:'
curl -s "$BASE/doctor/login" | grep -c 'Judge / Demo 1-click access'
curl -s -o /dev/null -w '%{http_code}\n' "$BASE/api/doctor/consultations"
curl -s -o /tmp/health.json -w '%{http_code}\n' "$BASE/api/health/gemini"; cat /tmp/health.json
```

Expected:

- `{"activeDraft":null,"isDemoMode":false}` — `true` means Gemini or Supabase env is missing.
- `1` for the landing judge strip and login button.
- `401` for the unauthenticated doctor API.
- `200` with `"ok":true` and six model entries.

## 5. Browser verification

- [ ] Landing page shows the **Hackathon judges → Judge access** strip.
- [ ] The strip opens `/doctor/login#judge-access` with the 1-click button.
- [ ] Live Mode does **not** display the judge email/password block.
- [ ] One-click access lands on `/doctor` showing only `JDG-` consultations in `judge-demo-clinic`.
- [ ] Sign out; the primary doctor sees only `VD-` consultations in `default-clinic`.
- [ ] No judge credentials appear in page source or network responses.
- [ ] Record a short intake, open it in the queue, and confirm **Patient's own voice** plays the original clip and the queue shows a **Voice saved** badge.
  - If playback is missing, check that migration `003` is applied and that the upload returned `204` from `/api/intake/audio`.

## 6. Healthcheck failures

| `models[].error` | Action |
|---|---|
| `not_configured` | `GEMINI_API_KEY` missing from the deployment |
| `model_not_found` | Fix the ID in `src/lib/ai/gemini-models.ts`, rebuild, redeploy |
| `auth_rejected` | Replace the API key |
| `rate_limited` | Wait and retry; endpoint allows 6 requests/minute per IP |
| `unreachable` | Check outbound access / retry |

## 7. Rollback

If judge access misbehaves, set `ENABLE_JUDGE_LOGIN=false` and redeploy. The judge button, strip, and endpoint are disabled; primary clinician login is unaffected.
