# VaaniDoc MVP — Architecture & Design Specification

**Date:** 2026-11-29  
**Status:** Ready for Approval  
**Selected Approach:** Option B — Next.js + Supabase + Gemini Live API (`gemini-3.5-transcribe-live`, `gemini-4-hydrogen`, `gemini-3.8-flash-tts`)

---

## 1. Intent, Vision & PRD Baseline

VaaniDoc is a voice-first pre-consultation intake assistant for clinics and hospitals in India (**"Every patient heard, in their own voice."**). Patients explain symptoms naturally in **Marathi (`mr`)** or **Hindi (`hi`)**; VaaniDoc transcribes their words verbatim, translates into English (and the doctor's preferred language: **English (`en`)**, **Hindi (`hi`)**, or **Marathi (`mr`)**), asks relevant clinician-approved follow-up questions one at a time, lets the patient review, correct, and confirm every detail, and persists a traceable consultation record for an authenticated doctor to inspect alongside clinical notes.

**Core promise:** Help doctors understand what the patient reported without losing the patient's original meaning.  
**Differentiator:** **Patient Meaning Verification** — the patient remains the source of their own story and explicitly verifies what gets shared before submission.

### Embedded Functional Requirements (`FR-01` – `FR-10` + P1)
- **FR-01:** Patient language selection (`mr` | `hi`), with all patient-facing instructions, buttons, consent, and summary rendered in the selected language.
- **FR-02:** Explicit consent gate recording consent status + UTC timestamp before any voice recording or AI processing begins.
- **FR-03:** Real device microphone capture with explicit Ready, Recording, Processing, Cancel, and Retry states (plus graceful denial/empty-audio handling).
- **FR-04:** Real speech-to-text (`gemini-3.5-transcribe-live` + `gemini-4-hydrogen` fallback) preserving the original-language transcript verbatim.
- **FR-05:** Faithful English translation without silently altering meaning; original-language text remains intact and accessible.
- **FR-06:** Follow-up assistant asks **one question at a time** strictly from the clinician-approved question bank; never diagnoses or invents facts.
- **FR-07:** Structured patient-reported summary distinguishing **`reported`**, **`no`**, **`unknown`**, and **`not_reported`** separately, referencing source transcript/question segments.
- **FR-08:** Patient verification supporting text and voice edits (retained in correction history) and explicit confirmation before submission.
- **FR-09:** Authenticated doctor dashboard showing preferred-language summary, preserved original transcript, English translation, correction history, uncertainty flags, and separate doctor clinical notes.
- **FR-10:** Persistent storage with unique human-readable consultation ID (`VD-XXXXXX`) and idempotency preventing duplicate submissions; never claim submission success before persistence confirms it.
- **P1 Included (lean):** Patient-language summary TTS read-back (`gemini-3.8-flash-tts`), doctor preferred-language switching (`en` | `hi` | `mr`), dashboard search/status filter, and `API_DOCUMENTATION.md`.

### Mandatory Medical Safety Rules (PRD Section 9)
1. Never diagnose, prescribe, or recommend treatment.
2. Never invent or infer missing information; distinguish **No**, **Unknown**, and **Not reported**.
3. Ask for clarification or flag uncertainty rather than guessing when speech or meaning is unclear.
4. Use only clinician-approved follow-up questions.
5. Preserve original transcript and all patient corrections in immutable history.
6. Label all extracted details as **patient-reported**; visually separate AI/patient data from doctor-entered notes.
7. Treat patient confirmation as **communication verification**, not clinical verification.
8. **Emergency red-flag workflow (user-confirmed):** When apparent severe symptoms appear (e.g., chest pain/pressure, severe breathing trouble, heavy bleeding, fainting, sudden weakness/slurred speech), show a persistent non-blocking alert banner instructing the patient to **alert clinic/hospital staff right away or call `108` / `112`**, offer an **"Express Finish & Submit"** shortcut alongside **"Stop & Seek Help"**, and surface a non-triage flag (`"Urgent symptoms mentioned — patient-reported, not triaged"`) on the doctor view **without** autonomous triage sorting.
9. **No raw audio retention by default:** Audio stays in browser memory during active capture and is discarded after transcription, cancel, or submit.

### Non-Goals
- No AI diagnosis/prescriptions, autonomous triage scoring, live consultation translation, EHR integration, appointment booking, insurance workflows, or predictive analytics.

---

## 2. Approaches Considered

| Option | Stack | Trade-offs | Decision |
|---|---|---|---|
| **A: PRD Default** | Next.js + Supabase + Sarvam AI + Gemini | Strongest regional Indic STT/TTS tuning, but requires managing two AI vendors and credentials. | Rejected |
| **B: Gemini-Native (Selected)** | Next.js + Supabase + `@google/genai` (`gemini-3.5-transcribe-live`, `gemini-4-hydrogen`, `gemini-3.8-flash-tts`) | Single AI key (`GEMINI_API_KEY`) for streaming Marathi/Hindi STT (`mr-IN`/`hi-IN`), structured JSON extraction, translation, and TTS read-back. Requires strict Zod/allow-list guardrails and verbatim preservation. | **Selected** |
| **C: Firebase + `eve`** | Firebase AI Logic + `eve` runtime | Extra Firebase CLI + App Check setup and autonomous agent runtime overkill for a strict fixed-question intake flow. | Rejected |

*Note on `build-agents` (`eve`) & `firebase-ai-logic-basics`:* Excluded per Option B selection; a schema-constrained Next.js state machine enforces Section 9 safety boundaries deterministically.

---

## 3. Runtime Modes (Live vs. Clearly Labeled Demo Mode)

Per user direction and PRD Section 17 (*"Use real integrations wherever credentials and services are available. Clearly label any mock or demo functionality."*):

- **Environment detection (`src/lib/env.ts`):**
  - `hasLiveGemini`: `Boolean(process.env.GEMINI_API_KEY)`
  - `hasLiveSupabase`: `Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY && process.env.SUPABASE_SERVICE_ROLE_KEY)`
- **Live Mode:** When configured, uses real Gemini APIs and real Supabase PostgreSQL + Auth + RLS.
- **Demo Mode Fallback:** If Gemini or Supabase env vars are missing locally, the app operates via a unified `IntakeRepository` / `AiGateway` interface backed by an **explicitly labeled local in-memory store (`globalThis` map)** and deterministic Marathi/Hindi demo AI responses:
  - A persistent, high-visibility top banner reads: **`Demo Mode — Simulated AI / In-Memory Session (Not persisted to a hospital database)`** (plus localized Marathi/Hindi banner on `/intake`).
  - Demo mode never claims real database persistence and allows local end-to-end testing + automated `vitest` verification without blocking on missing cloud keys.

---

## 4. System Architecture & Session Model

```mermaid
flowchart LR
    subgraph Patient["Patient Flow (/intake — Mobile & Kiosk Safe)"]
        P1["1. Select mr / hi"] --> P2["2. Consent Gate"]
        P2 --> P3["3. Mic Capture (16kHz PCM)"]
        P3 -->|"WebSocket + Ephemeral Token"| GL["Gemini 3.5 Transcribe Live"]
        P3 -.->|"Fallback on WS error"| API_T["POST /api/intake/transcribe"]
        GL --> P4["4. Verbatim Transcript + 1-by-1 Follow-up"]
        API_T --> P4
        P4 <--> API_A["POST /api/intake/analyze"]
        P4 --> P5["5. Review & Edit Transcript/Answers"]
        P5 -->|"POST /api/intake/edit"| API_E["Regenerate Summary + Correction Log"]
        API_E --> P6["6. Patient-Lang Summary + TTS Read-Back & Confirm"]
        P6 -->|"Idempotent submit"| API_S["POST /api/consultations/:id/confirm"]
    end

    subgraph Server["Next.js App Router API (Server-side Secrets)"]
        API_CUR["GET /api/consultations/current + POST /reset"]
        API_TOK["POST /api/live/token"]
        API_T["POST /api/intake/transcribe"]
        API_A["POST /api/intake/analyze"]
        API_E["POST /api/intake/edit"]
        API_TTS["POST /api/intake/tts"]
        API_S["POST /api/consultations/:id/confirm"]
        API_DOC["/api/doctor/consultations*"]
    end

    subgraph Data["Supabase PostgreSQL + Auth + RLS (or In-Memory Demo Store)"]
        DB[("consultations\nconsultation_answers\ncorrection_history\ndoctor_notes\ndoctor_profiles\naudit_logs")]
    end

    subgraph Doctor["Doctor Portal (/doctor)"]
        D1["Pre-seeded Email/Password Login"] --> D2["Chronological Queue + Search/Filter"]
        D2 --> D3["Preferred-Lang Summary (en/hi/mr)"]
        D3 --> D4["Original Transcript + Corrections + Uncertainty"]
        D3 --> D5["Separate Clinical Notes & Sign-off"]
    end

    API_S --> DB
    API_DOC <--> DB
    Doctor <--> API_DOC
```

### Patient Session Model (Personal Phone + Shared Clinic Tablet)
- **Start (`POST /api/consultations/start`):** Validates consent (`consentGiven === true`), creates draft consultation with unique `consultation_code` (`VD-XXXXXX`), stores SHA-256 `session_token_hash`, and sets an `HttpOnly`, `SameSite=Lax` cookie (`vaanidoc_session`).
- **Reload recovery (`GET /api/consultations/current`):** On load, `/intake` calls `GET /api/consultations/current`. If a valid `draft` cookie exists, it restores the patient's active step, language, transcript, answers, and emergency flag so accidental phone refreshes do not lose progress.
- **Kiosk isolation (`POST /api/consultations/reset`):** A prominent header button (**"New Patient / नवीन रुग्ण / नया मरीज़"**) calls `POST /api/consultations/reset`, clearing `vaanidoc_session` and local component state immediately so shared clinic tablets never leak a prior patient's draft.
- **Post-confirm receipt:** `POST /api/consultations/[id]/confirm` marks `status = 'submitted'`, clears the `vaanidoc_session` cookie (preventing back-button tampering or shared-tablet leakage of medical text), and sets URL query `?submitted=VD-XXXXXX` so refreshing the receipt still shows confirmation code `VD-XXXXXX` without exposing clinical text.

### Trust Boundaries & Doctor Provisioning (Our Call)
- **Server-only secrets:** `GEMINI_API_KEY` and `SUPABASE_SERVICE_ROLE_KEY` never leave Next.js server routes. `anon` browser clients have zero RLS access to consultation rows.
- **Ephemeral Live tokens:** `POST /api/live/token` validates the active draft cookie and calls `@google/genai` `ai.authTokens.create` (`v1alpha`, constrained to `gemini-3.5-transcribe-live`, `expireTime: +15m`, `newSessionExpireTime: +2m`).
- **Doctor auth & provisioning:** Pre-seeded email + password Supabase Auth accounts created via `scripts/seed-doctor.ts` (using Service Role Admin Auth API to populate `auth.users` + `doctor_profiles` under `clinic_id = 'default-clinic'`). No public doctor self-signup route in MVP so random users cannot claim clinic access.
- **Audit logging:** Patient consent, edits, confirmations, and doctor views/preference updates/notes/sign-offs append to `audit_logs`.

---

## 5. Database Schema (Supabase PostgreSQL)

Migration: `supabase/migrations/001_initial_schema.sql`

- **`clinics`**: `id (text PK)`, `name (text)`, `created_at (timestamptz)`
- **`doctor_profiles`**: `user_id (uuid PK refs auth.users)`, `clinic_id (text refs clinics)`, `full_name (text)`, `preferred_language (text check in ('en','hi','mr') default 'en')`, `created_at (timestamptz)`
- **`consultations`**:
  - `id (uuid PK default gen_random_uuid())`, `consultation_code (text unique not null)` (`VD-XXXXXX`)
  - `clinic_id (text not null refs clinics)`
  - `session_token_hash (text not null)`
  - `patient_language (text not null check in ('mr','hi'))`
  - `consent_given (boolean not null default false)`, `consent_timestamp (timestamptz)`
  - `status (text not null check in ('draft','submitted','reviewed') default 'draft')`
  - `original_transcript (text not null default '')` *(immutable initial transcript; never overwritten)*
  - `edited_transcript (text not null default '')` *(latest patient-verified original-language text)*
  - `english_translation (text not null default '')`
  - `uncertain_segments (jsonb not null default '[]')` — `[{ text, reason, source }]`
  - `emergency_flag_detected (boolean not null default false)`
  - `structured_summary (jsonb not null default '{}')` — canonical 8-field English object (Section 6)
  - `translated_summaries (jsonb not null default '{}')` — cached localized summary payloads `{ en?, hi?, mr? }` *(patient's language generated pre-confirmation in Step 5/6; doctor's preferred language generated/cached on read)*
  - `idempotency_key (text unique)`
  - `patient_confirmed (boolean not null default false)`, `patient_confirmed_at (timestamptz)`
  - `reviewed_at (timestamptz)`, `reviewed_by (uuid refs doctor_profiles(user_id))`
  - `created_at (timestamptz default now())`, `updated_at (timestamptz default now())`
- **`consultation_answers`**:
  - `id (uuid PK)`, `consultation_id (uuid refs consultations on delete cascade)`
  - `question_id (text not null)` *(allow-listed key)*
  - `question_text_patient_lang (text not null)`, `question_text_en (text not null)`
  - `answer_status (text not null check in ('reported','no','unknown','not_reported'))`
  - `original_answer (text not null default '')` *(immutable initial answer)*
  - `edited_answer (text not null default '')` *(latest edited answer)*
  - `english_translation (text not null default '')`
  - `uncertain (boolean not null default false)`, `uncertainty_reason (text)`
  - `created_at`, `updated_at` — unique `(consultation_id, question_id)`.
- **`correction_history`**:
  - `id (uuid PK)`, `consultation_id (uuid refs consultations on delete cascade)`
  - `target_type (text check in ('transcript','answer'))`, `target_key (text not null)`
  - `previous_text (text not null)`, `new_text (text not null)`
  - `edit_source (text check in ('text','voice'))`, `created_at (timestamptz default now())`
- **`doctor_notes`**: `id (uuid PK)`, `consultation_id (uuid refs consultations)`, `doctor_user_id (uuid refs doctor_profiles)`, `note_text (text not null)`, `created_at (timestamptz default now())`
- **`audit_logs`**: `id (uuid PK)`, `consultation_id (uuid nullable)`, `actor_type ('patient'|'doctor'|'system')`, `actor_id (text)`, `action (text)`, `metadata (jsonb)`, `created_at (timestamptz default now())`

---

## 6. AI Safety, Approved Question Bank & Verification Flow

### Clinician-Approved Question Bank (`src/lib/clinical/question-bank.ts`)
Tagged in code as **MVP Clinician-Reviewable Starter Copy (requires clinician sign-off prior to clinical deployment)**. Fixed 8-topic allow-list (`mr`, `hi`, `en` exact text):
1. `main_concern` — Main symptom/problem in patient's words
2. `symptom_location` — Location of pain/discomfort
3. `duration` — Onset and duration
4. `severity` — Patient-reported severity (mild / moderate / severe in own words)
5. `associated_symptoms` — Additional symptoms (fever, nausea, cough, dizziness, etc.)
6. `current_medications` — Current medicines or remedies taken
7. `allergies` — Known drug, food, or other allergies
8. `relevant_history` — Existing medical conditions or relevant past history

### Structured Output Schema (`gemini-4-hydrogen` JSON Schema + Zod Validation)
```ts
type TriStateField = {
  status: "reported" | "no" | "unknown" | "not_reported";
  value: string | null;        // required when reported; forced null otherwise
  source_ref: string | null;   // "initial_transcript" | "question:<question_id>"
  source_quote: string | null; // verbatim original snippet
  uncertain: boolean;
  uncertainty_note: string | null;
};
```
Gemini also returns:
- `english_translation` (faithful literal translation)
- `patient_language_summary` (concise bullet/prose recap in `mr` or `hi` strictly reflecting reported/no/unknown/not_reported items — used in Step 6 confirmation & TTS read-back)
- `uncertain_segments` (`[{ text, reason, source }]`)
- `emergency_red_flag` (`boolean` — re-evaluated on every `/api/intake/analyze` and `/api/intake/edit` so fixing a mis-transcribed trigger phrase clears a false positive)
- `next_question_id` (strictly an unanswered key from the 8-question bank, or `null` once sufficient context is collected; capped at max 5 follow-ups unless patient skips early)

### Steps 5–6 Verification & Read-Back Details
- **Step 5 (Review & Edit):** Patient sees (a) their editable original-language transcript, (b) each follow-up question + their editable answer (text edit or voice re-record), and (c) the live updated structured summary preview in their language. Saving any edit via `POST /api/intake/edit` writes `correction_history`, preserves `original_transcript` / `original_answer`, and regenerates `structured_summary`, `english_translation`, `translated_summaries[patient_language]`, and `emergency_flag_detected`.
- **Step 6 (Confirm & Read-Back):** Displays the final patient-language summary (`translated_summaries[patient_language]`) labeled clearly as patient-reported communication verification, plus a button to trigger `POST /api/intake/tts` (`gemini-3.8-flash-tts`, `audio/wav` in `mr-IN`/`hi-IN`), an **"Edit answers"** link back to Step 5, and an explicit **"Confirm & Send to Doctor"** button.

---

## 7. API Surface (`API_DOCUMENTATION.md` Target)

All handlers validate input via `zod` and return structured JSON errors without leaking secrets or stack traces:
- `GET /api/consultations/current` — Hydrates active `draft` consultation from `vaanidoc_session` cookie (or `{ activeDraft: null }`).
- `POST /api/consultations/start` — Records `patientLanguage` + `consentGiven: true` + `consentTimestamp`, creates draft `VD-XXXXXX`, sets `vaanidoc_session` cookie.
- `POST /api/consultations/reset` — Clears `vaanidoc_session` cookie for kiosk/shared-tablet reset.
- `POST /api/live/token` — Requires valid `draft` session; mints ephemeral token for `gemini-3.5-transcribe-live`.
- `POST /api/intake/transcribe` — Unary audio fallback (`gemini-4-hydrogen` over base64/multipart WAV) preserving verbatim `mr`/`hi` text.
- `POST /api/intake/analyze` — Persists initial complaint or follow-up answer (`original_*` + `edited_*`), updates `structured_summary`, `english_translation`, `translated_summaries[patient_language]`, `emergency_flag_detected`, and returns `nextQuestion`.
- `POST /api/intake/edit` — Appends `correction_history` (`transcript` or `answer`), updates `edited_*`, and recomputes `structured_summary`, `english_translation`, `translated_summaries[patient_language]`, and `emergency_flag_detected`.
- `POST /api/intake/tts` — Generates `audio/wav` read-back of `translated_summaries[patient_language]` via `gemini-3.8-flash-tts`.
- `POST /api/consultations/[id]/confirm` — Validates `draft` cookie + `idempotencyKey`; transitions `status = 'submitted'`, sets `patient_confirmed = true`, clears draft cookie, returns `{ consultationCode, status, submittedAt }`. Duplicate `idempotencyKey` returns `200` with existing receipt.
- `GET /api/doctor/consultations` — Authenticated doctor queue (`?status=all|submitted|reviewed&q=...`, ordered chronologically `created_at DESC`).
- `GET /api/doctor/consultations/[id]` — Authenticated clinic-scoped detail; generates/caches `translated_summaries[doctor.preferred_language]`, logs `audit_logs` view, returns structured summary + original/edited transcript + answers + corrections + uncertainty + notes.
- `PATCH /api/doctor/preferences` — Updates `doctor_profiles.preferred_language` (`'en'|'hi'|'mr'`).
- `POST /api/doctor/consultations/[id]/notes` — Inserts clinical note into `doctor_notes`, optionally marks `status = 'reviewed'`, logs `audit_logs`.

---

## 8. UX & Frontend Design System

- **Aesthetic Direction:** **Calm Clinical Paper & Restrained Teal** — bright white (`#FFFFFF`) and soft slate (`#F8FAFC`) surfaces, high-contrast ink (`#0F172A`), medical teal primary (`#0F766E`), trust blue (`#0369A1`), amber uncertainty badges (`#B45309` on `#FEF3C7` with alert icon), red emergency staff-alert banner (`#B91C1C` on `#FEF2F2` with warning icon), and tinted doctor-notes surface (`#F0FDFA` with `#0F766E` border).
- **Typography (`next/font/google`):** `Figtree` (headings/UI), `Noto Sans Devanagari` + `Noto Sans` (Marathi/Hindi + English body, `>= 18px` on patient intake), `JetBrains Mono` (consultation IDs & timestamps).
- **Accessibility & Mobile-First Controls:** `min-h-dvh`, `>= 48px` tap targets, `>= 72px` circular microphone stage with explicit `Ready / Listening / Processing / Error` labels, `aria-live` caption streaming, `prefers-reduced-motion` compliance, and persistent `"New Patient / Reset"` button.
- **Doctor Visual Separation:** Structured AI/patient summary explicitly badged *"Patient-reported via VaaniDoc — Not a diagnosis"* with tri-state pills (`Reported`, `No`, `Unknown`, `Not reported`) and source-quote chips; original transcript & correction diffs in a dedicated inspection tab/panel; Doctor Notes & Review Sign-off in a separate bordered panel.

---

## 9. Phased Execution Parts & 10-Case Validation Matrix

1. **Part 1 — Foundation, Design System & Supabase Schema:** Next.js App Router + Tailwind + `vitest`, CSS tokens & fonts, `001_initial_schema.sql` + RLS + `seed-doctor.ts`, env/runtime mode detection, Zod schemas, 8-question bank, repository/session helpers + unit tests.
2. **Part 2 — Patient Voice Intake & Gemini Live Pipeline:** `/api/consultations/start|current|reset`, `/api/live/token`, `/api/intake/transcribe|analyze`, 16kHz PCM `AudioWorklet` + Live WS + fallback capture, localized Marathi/Hindi `/intake` UI (Language -> Consent -> Voice -> Emergency Alert Banner -> 1-by-1 Follow-up) + tests.
3. **Part 3 — Verification, Read-Back & Idempotent Submit:** `/api/intake/edit`, `/api/intake/tts`, `/api/consultations/[id]/confirm`, Step 5 edit/correction diffing, Step 6 patient-language summary + audio read-back + receipt `VD-XXXXXX` + tests.
4. **Part 4 — Doctor Portal, API Docs & Verification:** `/doctor/login`, `/doctor`, `/doctor/consultations/[id]`, `/api/doctor/*` + `audit_logs`, `API_DOCUMENTATION.md`, `vitest` + `tsc --noEmit` + `next build`, and 10-case verification harness.

### 10 Representative Validation Cases (PRD Section 15)
1. Pure Marathi symptom intake -> verbatim Marathi preserved + English/Doctor summary accurate.
2. Pure Hindi symptom intake -> verbatim Hindi preserved + English/Doctor summary accurate.
3. Fast/accented Marathi or Hindi speech -> understandable capture or uncertainty flagged cleanly.
4. Background noise / short or silent mic audio -> graceful empty/noise prompt with Retry + text fallback.
5. Code-switched Marathi/Hindi/English (e.g., *"तीन दिवसांपासून high fever आणि throat pain आहे"*) -> mixed words preserved without distortion.
6. Vague/unclear symptom description -> follow-up questions asked one at a time + uncertainty shown.
7. Explicit "No" vs "I don't know" vs unasked fields -> tri-state separation (`no` vs `unknown` vs `not_reported`).
8. Patient text or voice correction in Step 5 -> `original_transcript`/`original_answer` preserved, `correction_history` logged, summary updated (including clearing false-positive emergency flag if edited out).
9. Translation/API failure or Live WS drop -> fallback transcription or clean Retry without fake success or lost edits.
10. Duplicate submit / double-click with same `idempotencyKey` -> single consultation row, `200` idempotent receipt returned.
