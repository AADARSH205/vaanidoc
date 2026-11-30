# VaaniDoc

**Every patient heard, in their own voice.**  
Voice-first AI pre-consultation communication assistant for clinics and hospitals in India (Marathi, Hindi, English).

> **Safety Notice:** VaaniDoc supports pre-consultation communication only. It does **not** diagnose, prescribe, recommend treatment, or perform autonomous emergency triage.

## Hackathon

Built for the **Scaler × Wispr Flow “India Runs on Voice”** hackathon (Healthcare track). The build was developed hands-free with Wispr Flow; runtime speech recognition and read-back are powered by Gemini. Repository keyword: `wispr`.

### Where Wispr Flow fits

Two different voices, deliberately separated:

- **Building the product:** the hands-free, voice-first workflow and the interface itself were developed with Wispr Flow.
- **Serving the patient:** the patient speaks Marathi/Hindi/English in the browser; Gemini Live streams the transcript, with a server-side transcription fallback.
- **Serving the clinician:** every fact stays attached to the patient's exact words, and the opening complaint is kept as audio so the doctor can *hear* the mother tongue, not only read a translation.

There is no disabled “coming soon” control in the product: a sponsor integration is either working and labeled, or absent.

## Stack

- **Frontend / Backend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Voice & AI (`@google/genai`):** `gemini-3.5-transcribe-live` (ephemeral-token streaming STT), `gemini-3.5-flash-lite` with fallback `gemini-3.6-flash` / `gemini-3.8-flash` (fallback transcription, non-diagnostic structured JSON extraction, doctor-language translation), `gemini-3.8-flash-tts` with fallback `gemini-3.8-flash-lite-tts` (summary read-back)
- **Database & Auth:** Supabase PostgreSQL + Supabase Auth + Row Level Security (with clearly labeled local **Demo Mode** when env keys are omitted)

## Quick Start

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional Live Mode configuration (copy `.env.example` to `.env.local` and fill keys):
   - `GEMINI_API_KEY`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - Optional judge 1-click access on a live deployment: `ENABLE_JUDGE_LOGIN=true`, `JUDGE_DOCTOR_EMAIL`, `JUDGE_DOCTOR_PASSWORD`. Sign-in happens server-side, so the judge password is never included in page HTML.
3. If using Live Supabase:
   - Apply `supabase/migrations/001_initial_schema.sql`, `002_add_english_patient_language.sql`, and `003_add_consultation_audio.sql` in your Supabase SQL editor / CLI.
   - Seed a doctor account (and optionally 5 synthetic sample consultations):
     ```bash
     npm run seed:doctor
     npm run seed:demo
     ```
   - Optional dedicated judge demo clinic and account (idempotent; requires `JUDGE_DOCTOR_EMAIL` / `JUDGE_DOCTOR_PASSWORD`):
     ```bash
     npm run seed:judge
     ```
     This creates the isolated `judge-demo-clinic` with synthetic `JDG-` consultations. It refuses the primary email/clinic and any clinic that already holds non-judge data, so judge login cannot see the primary clinician's queue.
4. Start the app:
   ```bash
   npm run dev
   ```
   - Patient intake: `http://localhost:3000/intake`
   - Doctor dashboard: `http://localhost:3000/doctor` (in Demo Mode, login defaults to `doctor@vaanidoc.local` / `vaanidoc-demo-pass`)

## Verification

```bash
npm test          # Vitest unit, API, and 10-case PRD validation suite
npm run typecheck # TypeScript check
npm run lint      # ESLint
npm run build     # Production Next.js build
```

Read-only Gemini readiness check (no generation, no DB writes):

```bash
curl -i https://<your-origin>/api/health/gemini
```

Returns `200` when every configured model ID is reachable and `503` with the failing model otherwise. Set `ENABLE_JUDGE_LOGIN=true` plus the judge credentials in Vercel before the finale, otherwise the 1-click button stays hidden on the live site. Run `npm run seed:judge` first so those credentials resolve to the isolated judge clinic rather than the primary clinician's queue.

## 60-second judge demo

One sentence per beat; the clicks are exact.

1. **0:00 — The problem.** “An Indian OPD doctor has 4–6 minutes per patient and no shared language, so the history gets lost.”
2. **0:10 — The strip.** On the landing page, choose **Judge access** — server-side sign-in into an isolated demo clinic, no password in the page.
3. **0:20 — Speak.** Open `/intake`, pick मराठी, consent, tap the mic and say: *“तीन दिवसांपासून ताप आणि घशात दुखत आहे.”* (A typed sample chip is available if the room is loud.)
4. **0:30 — Verify.** The patient sees the transcript and corrects one word; the original is preserved, never overwritten.
5. **0:40 — Hear her.** Back in the queue, open the new case and press **Play original recording**. “The doctor doesn't just read the translation — she hears the mother tongue.”
6. **0:50 — Read her.** Switch the summary language to मराठी/हिन्दी; show that every field still carries the patient's quoted words and that *No / Unknown / Not reported* are different states.
7. **1:00 — Sign off.** Add a dictated-style clinical note; the AI section and the clinician section never mix. Urgent symptoms are flagged, never triaged.

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for all 19 endpoint schemas and cURL examples.

## Measured impact

The queue’s **Measured intake** strip is computed from real timestamps, not marketing copy:

- **Average intake time** — consent to patient confirmation.
- **Fields captured** — topics with an explicit *reported* or *no* answer, out of the eight clinician-approved topics.
- **Follow-ups asked** — questions the patient actually answered.
- **Clinician time saved** — measured intake time compared with a **4-minute manual history-taking baseline**. This is an assumption and is labeled as an estimate in the UI, never as a clinical claim.

## Honest limitations

- VaaniDoc supports pre-consultation communication only. It does **not** diagnose, prescribe, or autonomously triage, and it does not reorder the queue by urgency.
- The eight-topic question bank is starter copy that needs clinician sign-off before live clinical deployment.
- Voice clips are stored per consultation only after explicit consent, served through a clinic-scoped route with `no-store`, and deleted with the consultation row (migration `003`).
- Demo Mode data is synthetic and clearly labeled; live mode runs on Supabase with row-level security.
- Streaming transcription needs a working network. If the Live session or its token fails, the recording is still transcribed by the server fallback rather than being lost.

Deployment, judge-access, and Gemini healthcheck steps: [docs/deployment-checklist.md](./docs/deployment-checklist.md).
