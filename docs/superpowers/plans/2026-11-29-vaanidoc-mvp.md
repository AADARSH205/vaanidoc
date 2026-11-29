# VaaniDoc MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the 4-part VaaniDoc MVP — a voice-first Marathi/Hindi patient pre-consultation intake web app with patient meaning verification, Gemini Live streaming transcription, idempotent Supabase persistence, and an authenticated multilingual doctor review workspace.

**Architecture:** A single Next.js App Router + TypeScript application keeps all Gemini (`@google/genai`) and Supabase Service Role credentials server-side. Patients authenticate via an `HttpOnly` SHA-256-hashed session cookie (`vaanidoc_session`) scoped to a single `draft` consultation and stream 16kHz PCM audio to `gemini-3.5-transcribe-live` using short-lived ephemeral tokens (with a unary `gemini-4-hydrogen` fallback), while `gemini-4-hydrogen` extracts tri-state structured summaries and selects one question at a time from a fixed 8-topic clinician-approved bank. Doctors authenticate via Supabase Auth (`@supabase/ssr`) scoped by `doctor_profiles.clinic_id` RLS, with an explicitly labeled local Demo Mode fallback when cloud env vars are absent.

**Architecture Diagram:**

```mermaid
graph TD
    subgraph "Part 1: Foundation & Persistence"
        ENV["src/lib/env.ts + i18n"] --> QB["src/lib/clinical/question-bank.ts"]
        DB["supabase/migrations/001_initial_schema.sql"] --> REPO["src/lib/db/repository.ts"]
        AUTH_P["src/lib/auth/patient-session.ts"] --> REPO
    end

    subgraph "Part 2: Voice Intake & Live STT"
        PCM["public/audio/pcm-worklet.js + pcm-recorder.ts"] --> LIVE["live-transcribe-client.ts"]
        LIVE -->|"/api/live/token"| GEM["src/lib/ai/gemini-intake.ts"]
        PCM -->|"fallback /api/intake/transcribe"| GEM
        UI_IN["/intake PatientIntakeFlow"] -->|"/api/consultations/start,current,reset + /api/intake/analyze"| REPO
        UI_IN --> GEM
    end

    subgraph "Part 3: Verification, Read-back & Submit"
        UI_REV["ReviewEditStep + ConfirmSubmitStep"] -->|"/api/intake/edit + /api/intake/tts + /api/consultations/:id/confirm"| REPO
        UI_REV --> GEM
    end

    subgraph "Part 4: Doctor Workspace & Docs"
        AUTH_D["src/lib/auth/doctor-session.ts"] --> DOC_API["/api/doctor/consultations* & /preferences"]
        DOC_API --> REPO
        DOC_API --> GEM
        DOC_UI["/doctor/login, /doctor, /doctor/consultations/[id]"] --> DOC_API
        DOCS["API_DOCUMENTATION.md + 10-case PRD tests"]
    end
```

**Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, `@google/genai` (`>= 2.24.0`), `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `vitest`.

**Spec:** [2026-11-29-vaanidoc-mvp-design.md](file:///Users/patilpandurang/Desktop/project/hackthon/vaanidoc%20/docs/superpowers/specs/2026-11-29-vaanidoc-mvp-design.md)

## Global Constraints

- **Languages:** Patients select Marathi (`mr`) or Hindi (`hi`); all patient-facing copy renders in the selected language. Doctors view summaries in their saved `preferred_language` (`en`, `hi`, or `mr`).
- **Gemini Models (Current SDK `@google/genai >= 2.24.0`):** `gemini-3.5-transcribe-live` (ephemeral token via `v1alpha`, `mr-IN`/`hi-IN`, `mode: "VERBATIM"`), `gemini-4-hydrogen` (structured JSON + fallback transcription + translation), `gemini-3.8-flash-tts` (`audio/wav` read-back). Never use deprecated `gemini-2.5-*`, `gemini-2.0-*`, or `gemini-1.5-*` models or `@google/generative-ai`.
- **Medical Safety Rules:** Never diagnose, prescribe, or recommend treatment; never invent missing facts; distinguish `"reported" | "no" | "unknown" | "not_reported"`; ask **one** clinician-approved question at a time from the fixed 8-topic bank; preserve `original_transcript` and `original_answer` verbatim forever; record all patient edits in `correction_history`; label AI/summary output as patient-reported; visually separate Doctor Notes from AI/patient content.
- **Emergency Red Flags:** Persistent non-blocking alert (`alert clinic/hospital staff right away or call 108 / 112`) + express finish/stop option; re-evaluated on edits; surfaced on `/doctor` as a non-triage flag (`Urgent symptoms mentioned — patient-reported, not triaged`) while preserving chronological order (`created_at DESC`).
- **Privacy & Integrity:** No raw audio stored in DB or disk; audio stays in browser RAM until transcribed/canceled/reset. Never expose `GEMINI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` client-side. Never claim submission success before persistence confirms; duplicate `idempotencyKey` submissions return existing `200` receipt (`VD-XXXXXX`).
- **Demo Mode Honesty:** If Gemini or Supabase env vars are missing, show persistent high-visibility banner (`Demo Mode — Simulated AI / In-Memory Session (Not persisted to a hospital database)`).
- **UI Accessibility:** Light clinical palette (`#FFFFFF`, `#F8FAFC`, `#0F766E`, `#0369A1`), `Figtree` + `Noto Sans Devanagari` + `Noto Sans` + `JetBrains Mono`, `>= 18px` patient body text, `>= 48px` touch targets, `>= 72px` mic button, `prefers-reduced-motion` support.

## Review Focus

1. **Silent / permission-denied / zero-byte mic capture:** Browser denies mic or produces <0.5s or near-zero RMS audio; `/intake` and `pcm-recorder.ts` must reject empty capture without calling STT and show localized Retry + "Type instead" controls.
2. **Live WebSocket drop mid-recording:** `gemini-3.5-transcribe-live` disconnects mid-utterance; client must keep the in-memory PCM/WAV buffer intact and seamlessly fall back to `POST /api/intake/transcribe` without losing spoken audio.
3. **False-positive emergency phrase edited out in Step 5:** A mis-transcribed emergency trigger sets `emergency_flag_detected = true`, then patient edits the transcript in Step 5; `/api/intake/edit` must re-evaluate `emergency_red_flag` and clear `emergency_flag_detected = false` while preserving the correction log.
4. **Double-tap or retry on confirmation (`POST /api/consultations/[id]/confirm`):** Two concurrent or sequential POSTs with the same `idempotencyKey` (or already-submitted consultation) must return the same `VD-XXXXXX` receipt cleanly without duplicate rows, and subsequent draft edits must fail with `409`.
5. **Shared clinic tablet vs. personal phone reload:** Refreshing `/intake` mid-draft resumes the patient's `draft` via `GET /api/consultations/current`; tapping `"New Patient / Reset"` (`POST /api/consultations/reset`) or submitting (`confirm`) clears `vaanidoc_session` cookie so the next patient never sees the prior patient's clinical data.

---

## Part 1 — Foundation, Design System & Supabase Schema

### Task 1: Project Scaffold, Design Tokens, Environment Check & Clinician Question Bank

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `src/app/layout.tsx`, `src/app/globals.css`
- Create: `src/lib/env.ts`
- Create: `src/lib/clinical/types.ts`
- Create: `src/lib/clinical/question-bank.ts`
- Create: `src/lib/i18n/patient.ts`
- Test: `tests/clinical/question-bank-and-env.test.ts`

**Interfaces:**
- Produces `src/lib/env.ts`: `getRuntimeMode(): { hasLiveGemini: boolean; hasLiveSupabase: boolean; isDemoMode: boolean }`
- Produces `src/lib/clinical/types.ts`: `PatientLanguage` (`'mr' | 'hi'`), `DoctorLanguage` (`'en' | 'hi' | 'mr'`), `FieldStatus` (`'reported' | 'no' | 'unknown' | 'not_reported'`), `TriStateField`, `QuestionId`, `StructuredSummary`, `UncertainSegment`, `ConsultationRecord`, `ConsultationAnswerRecord`, `CorrectionRecord`, `DoctorNoteRecord`, `AuditLogRecord`
- Produces `src/lib/clinical/question-bank.ts`: `APPROVED_QUESTION_IDS`, `QUESTION_BANK`, `getQuestionById(id: QuestionId)`
- Produces `src/lib/i18n/patient.ts`: `getPatientCopy(lang: PatientLanguage)`

- [ ] **Step 1: Initialize git, Next.js project manifest, TypeScript, Tailwind CSS, and Vitest**

  Create `package.json` with Next.js (`^15.3.0`), React (`^19.0.0`), `@google/genai` (`^1.0.0` or latest `>= 2.24.0` installed via `npm install`), `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `lucide-react`, `vitest`, `@vitejs/plugin-react`, `tsx`, `@tailwindcss/postcss`, `tailwindcss`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`. Initialize git (`git init`), install dependencies (`npm install`), and configure `tsconfig.json` (`strict: true`, `@/* -> ./src/*`), `vitest.config.ts`, `next.config.ts`, `.env.example`, and `.gitignore`.

- [ ] **Step 2: Write the failing test for runtime mode detection and clinician question bank**

  Create `tests/clinical/question-bank-and-env.test.ts`:
  ```ts
  import { describe, expect, it, afterEach } from "vitest";
  import { getRuntimeMode } from "@/lib/env";
  import { APPROVED_QUESTION_IDS, QUESTION_BANK, getQuestionById } from "@/lib/clinical/question-bank";
  import { getPatientCopy } from "@/lib/i18n/patient";

  describe("runtime mode & question bank", () => {
    const origEnv = { ...process.env };
    afterEach(() => { process.env = { ...origEnv }; });

    it("detects Demo Mode when Gemini or Supabase keys are missing", () => {
      delete process.env.GEMINI_API_KEY;
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      expect(getRuntimeMode()).toEqual({ hasLiveGemini: false, hasLiveSupabase: false, isDemoMode: true });
    });

    it("detects Live Mode only when Gemini and Supabase keys are present", () => {
      process.env.GEMINI_API_KEY = "test-key";
      process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
      process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
      expect(getRuntimeMode()).toEqual({ hasLiveGemini: true, hasLiveSupabase: true, isDemoMode: false });
    });

    it("exposes exactly the 8 clinician-approved topics with mr, hi, and en text", () => {
      expect(APPROVED_QUESTION_IDS).toEqual([
        "main_concern", "symptom_location", "duration", "severity",
        "associated_symptoms", "current_medications", "allergies", "relevant_history",
      ]);
      for (const id of APPROVED_QUESTION_IDS) {
        const q = getQuestionById(id);
        expect(q?.prompts.mr.length).toBeGreaterThan(5);
        expect(q?.prompts.hi.length).toBeGreaterThan(5);
        expect(q?.prompts.en.length).toBeGreaterThan(5);
      }
      expect(Object.keys(QUESTION_BANK)).toHaveLength(8);
    });

    it("provides localized patient UI copy for Marathi and Hindi", () => {
      expect(getPatientCopy("mr").consentButton).not.toBe(getPatientCopy("hi").consentButton);
      expect(getPatientCopy("mr").emergencyTitle.length).toBeGreaterThan(5);
      expect(getPatientCopy("hi").emergencyTitle.length).toBeGreaterThan(5);
    });
  });
  ```

- [ ] **Step 3: Run test to verify it fails**

  Run: `npx vitest run tests/clinical/question-bank-and-env.test.ts`
  Expected: FAIL with module not found (`@/lib/env`, `@/lib/clinical/question-bank`).

- [ ] **Step 4: Implement `env.ts`, `types.ts`, `question-bank.ts`, `patient.ts`, `layout.tsx`, and `globals.css`**

  - Implement `getRuntimeMode()` in `src/lib/env.ts`.
  - Define canonical TypeScript types in `src/lib/clinical/types.ts` including `TriStateField` (`status: 'reported' | 'no' | 'unknown' | 'not_reported'`), 8-field `StructuredSummary`, and `ConsultationRecord`.
  - Populate `src/lib/clinical/question-bank.ts` (clearly commented as MVP clinician-reviewable starter copy) and `src/lib/i18n/patient.ts` (Marathi + Hindi UI strings for language selection, consent text, mic states, emergency alert `108` / `112`, edit/confirm labels, and Demo Mode warning).
  - Add Calm Clinical Paper & Restrained Teal tokens, `Figtree` + `Noto Sans Devanagari` + `Noto Sans` + `JetBrains Mono` in `src/app/layout.tsx`, and `prefers-reduced-motion` rules in `src/app/globals.css`.

- [ ] **Step 5: Run test and verify it passes, then commit**

  Run: `npx vitest run tests/clinical/question-bank-and-env.test.ts`
  Expected: PASS (4 passed).
  Commit: `git add package.json tsconfig.json next.config.ts postcss.config.mjs vitest.config.ts .env.example .gitignore src/ tests/clinical/ && git commit -m "feat: scaffold VaaniDoc foundation, tokens, env check, and question bank"`

---

### Task 2: Supabase Schema, RLS, Seed Script & Repository / Session Layer

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`
- Create: `scripts/seed-doctor.ts`
- Create: `src/lib/auth/patient-session.ts`
- Create: `src/lib/db/supabase-server.ts`
- Create: `src/lib/db/repository.ts`
- Test: `tests/db/repository-and-session.test.ts`

**Interfaces:**
- Consumes: `src/lib/clinical/types.ts`, `src/lib/env.ts`
- Produces:
  - `src/lib/auth/patient-session.ts`: `generateRawToken(): string`, `hashSessionToken(token: string): string`, `createConsultationCode(): string`, `PATIENT_SESSION_COOKIE`, `getPatientSessionCookie(): Promise<string | null>`, `setPatientSessionCookie(res: NextResponse, rawToken: string): void`, `clearPatientSessionCookie(res: NextResponse): void`
  - `src/lib/db/repository.ts`: `getIntakeRepository(): IntakeRepository` (auto-selects `SupabaseIntakeRepository` when `hasLiveSupabase` is true, else singleton `InMemoryDemoRepository` pre-populated with one realistic Marathi demo consultation for `/doctor`)
  - `IntakeRepository` methods: `createDraftConsultation(...)`, `findDraftByTokenHash(tokenHash)`, `findByIdForPatient(id, tokenHash)`, `saveInitialTranscript(...)`, `upsertAnswer(...)`, `applyCorrection(...)`, `updateSummaryAndFlags(...)`, `confirmConsultation(id, tokenHash, idempotencyKey)`, `listConsultationsForDoctor(clinicId, filters)`, `getConsultationDetailForDoctor(id, clinicId)`, `cacheTranslatedSummary(...)`, `getDoctorProfile(userId)`, `updateDoctorLanguage(userId, lang)`, `addDoctorNote(...)`, `appendAuditLog(...)`

- [ ] **Step 1: Write the failing test for repository invariants and session token hashing**

  Create `tests/db/repository-and-session.test.ts` testing:
  1. `hashSessionToken()` produces deterministic SHA-256 hex distinct from raw token.
  2. `createDraftConsultation()` requires `consentGiven === true` and issues unique `VD-XXXXXX` code.
  3. `applyCorrection()` updates `edited_transcript` / `edited_answer`, preserves `original_transcript` / `original_answer` untouched, and appends an immutable `correction_history` entry.
  4. `confirmConsultation()` transitions `draft` -> `submitted`, sets `patient_confirmed_at`, and calling it again with the same `idempotencyKey` returns the exact same receipt without error or duplication; calling `applyCorrection()` afterward throws a locked/submitted error.
  5. `findByIdForPatient()` rejects mismatched `session_token_hash`.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/db/repository-and-session.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Create SQL migration, seed script, session helper, and dual-mode repository**

  - Write `supabase/migrations/001_initial_schema.sql` with all 7 tables (`clinics`, `doctor_profiles`, `consultations`, `consultation_answers`, `correction_history`, `doctor_notes`, `audit_logs`), foreign keys, `status`/`language`/`answer_status` check constraints, unique `idempotency_key`, default `'default-clinic'` row, and RLS policies (`anon` denied on consultation tables; authenticated `doctor_profiles` allowed per matching `clinic_id`).
  - Write `scripts/seed-doctor.ts` to seed a doctor user via Supabase Admin Auth API (`email`, `password`, `clinic_id: 'default-clinic'`).
  - Implement `src/lib/auth/patient-session.ts`, `src/lib/db/supabase-server.ts`, and `src/lib/db/repository.ts` (`InMemoryDemoRepository` + `SupabaseIntakeRepository`).

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/db/repository-and-session.test.ts`
  Expected: PASS (5 passed).
  Commit: `git add supabase/ scripts/ src/lib/auth/ src/lib/db/ tests/db/ && git commit -m "feat: add Supabase schema, RLS, session security, and dual-mode repository"`

---

## Part 2 — Patient Voice Intake & Gemini Live Pipeline

### Task 3: Gemini AI Service (`gemini-3.5-transcribe-live` Ephemeral Tokens, `gemini-4-hydrogen` Intake Analyzer, `gemini-3.8-flash-tts`)

**Files:**
- Create: `src/lib/ai/schemas.ts`
- Create: `src/lib/ai/gemini-intake.ts`
- Test: `tests/ai/gemini-intake.test.ts`

**Interfaces:**
- Consumes: `src/lib/clinical/types.ts`, `src/lib/clinical/question-bank.ts`, `src/lib/env.ts`
- Produces:
  - `src/lib/ai/schemas.ts`: `IntakeAnalysisOutputSchema`, `normalizeStructuredSummary(raw)`, `containsDiagnosticOrPrescriptiveLeak(text)`
  - `src/lib/ai/gemini-intake.ts`:
    - `mintLiveTranscribeToken(): Promise<{ token: string; expiresAt: string; model: 'gemini-3.5-transcribe-live' }>`
    - `transcribeAudioFallback(audioBase64: string, mimeType: string, language: PatientLanguage): Promise<{ transcript: string; uncertainSegments: UncertainSegment[] }>`
    - `analyzeIntakeTurn(input: AnalyzeTurnInput): Promise<AnalyzeTurnResult>`
    - `translateDoctorSummary(summary: StructuredSummary, originalTranscript: string, targetLang: DoctorLanguage): Promise<LocalizedSummary>`
    - `synthesizeSummarySpeech(text: string, language: PatientLanguage): Promise<{ wavBuffer: Uint8Array; mimeType: 'audio/wav' }>`

- [ ] **Step 1: Write the failing test for AI output guardrails, tri-state validation, and Demo Mode analyzer**

  Create `tests/ai/gemini-intake.test.ts` testing:
  1. `normalizeStructuredSummary()` forces `value = null` whenever `status !== 'reported'`, and fills missing topics with `{ status: 'not_reported', value: null, source_ref: null, source_quote: null, uncertain: false, uncertainty_note: null }`.
  2. `analyzeIntakeTurn()` rejects/drops any `next_question_id` not in `APPROVED_QUESTION_IDS` or already answered, and strips diagnostic/prescriptive claims if an LLM returns one.
  3. Demo Mode `analyzeIntakeTurn()` detects Marathi/Hindi/English code-switched fever/throat pain, picks one unanswered question at a time, distinguishes `"no"` vs `"unknown"` vs `"not_reported"`, flags emergency red flags (e.g. chest pain / breathing difficulty), and clears `emergencyFlag` when edited out.
  4. `synthesizeSummarySpeech()` in Demo Mode returns a valid RIFF `audio/wav` buffer so Step 6 audio playback works cleanly offline too.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/ai/gemini-intake.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Implement Zod schemas, safety guardrails, `@google/genai` Live/4-Hydrogen/TTS calls, and Demo Mode logic**

  - Live implementation uses `@google/genai`: `ai.authTokens.create` (`apiVersion: 'v1alpha'`, constrained to `'gemini-3.5-transcribe-live'`), `ai.models.generateContent` (`model: 'gemini-4-hydrogen'`, `responseMimeType: 'application/json'`, `responseJsonSchema`), and `ai.models.generateContent` (`model: 'gemini-3.8-flash-tts'`, `responseModalities: ['AUDIO']`).
  - Prompt instructions explicitly enforce PRD Section 9 (non-diagnostic, patient-reported, tri-state separation, verbatim `mr`/`hi` preservation, uncertainty flagging, `patient_language_summary` generation).

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/ai/gemini-intake.test.ts`
  Expected: PASS (4 passed).
  Commit: `git add src/lib/ai/ tests/ai/ && git commit -m "feat: add Gemini Live token, 4-hydrogen structured intake, TTS, and safety guardrails"`

---

### Task 4: Patient Intake API Routes (`start`, `current`, `reset`, `live/token`, `transcribe`, `analyze`)

**Files:**
- Create: `src/app/api/consultations/start/route.ts`
- Create: `src/app/api/consultations/current/route.ts`
- Create: `src/app/api/consultations/reset/route.ts`
- Create: `src/app/api/live/token/route.ts`
- Create: `src/app/api/intake/transcribe/route.ts`
- Create: `src/app/api/intake/analyze/route.ts`
- Test: `tests/api/patient-intake-routes.test.ts`

**Interfaces:**
- Consumes: `src/lib/db/repository.ts`, `src/lib/auth/patient-session.ts`, `src/lib/ai/gemini-intake.ts`, `src/lib/clinical/question-bank.ts`
- Produces: Next.js Route Handlers (`GET`, `POST`) accepting/returning typed JSON payloads validated with `zod`.

- [ ] **Step 1: Write the failing test covering consent gate, session cookie authorization, draft hydration, kiosk reset, and analyze flow**

  Create `tests/api/patient-intake-routes.test.ts` testing:
  1. `POST /api/consultations/start` returns `400` when `consentGiven !== true`; returns `201` with `consultationId`, `consultationCode`, `consentTimestamp`, and `Set-Cookie: vaanidoc_session=...; HttpOnly`.
  2. `GET /api/consultations/current` returns `{ activeDraft: null }` with no cookie, and restores the draft consultation when cookie matches.
  3. `POST /api/consultations/reset` clears `vaanidoc_session` cookie.
  4. `POST /api/live/token` returns `401` without valid draft cookie; returns `demoMode: true` marker or live token when valid.
  5. `POST /api/intake/transcribe` rejects empty audio (`400`) and transcribes fallback WAV when valid.
  6. `POST /api/intake/analyze` saves `original_transcript` on initial turn, stores answer on follow-up turn, returns `nextQuestion` from `QUESTION_BANK`, and rejects already-submitted consultations (`409`).

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/api/patient-intake-routes.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Implement all 6 route handlers with Zod validation and structured error responses**

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/api/patient-intake-routes.test.ts`
  Expected: PASS (6 passed).
  Commit: `git add src/app/api/consultations/ src/app/api/live/ src/app/api/intake/transcribe/ src/app/api/intake/analyze/ tests/api/ && git commit -m "feat: add patient intake, session hydration/reset, and live token API routes"`

---

### Task 5: Browser 16kHz PCM Capture, Live Transcribe Client & `/intake` UI (Steps 1–4)

**Files:**
- Create: `public/audio/pcm-worklet.js`
- Create: `src/lib/audio/pcm-recorder.ts`
- Create: `src/lib/audio/live-transcribe-client.ts`
- Create: `src/components/DemoModeBanner.tsx`
- Create: `src/components/intake/VoiceRecorderButton.tsx`
- Create: `src/components/intake/EmergencyAlertBanner.tsx`
- Create: `src/components/intake/PatientIntakeFlow.tsx`
- Create: `src/app/page.tsx`, `src/app/intake/page.tsx`
- Test: `tests/audio/pcm-recorder.test.ts`

**Interfaces:**
- Produces `src/lib/audio/pcm-recorder.ts`: `float32ToInt16Pcm(samples: Float32Array): Int16Array`, `computeRmsEnergy(samples: Float32Array): number`, `encodeWavFromInt16(pcm: Int16Array, sampleRate?: number): Uint8Array`, `isUtteranceTooQuietOrShort(pcm: Int16Array, sampleRate?: number): boolean`
- Produces `src/lib/audio/live-transcribe-client.ts`: `startLiveTranscribeSession(opts)` connecting `@google/genai` `ai.live.connect({ model: 'gemini-3.5-transcribe-live' })` with `VERBATIM` mode and falling back to `/api/intake/transcribe` on WebSocket failure or Demo Mode.

- [ ] **Step 1: Write the failing test for PCM conversion, RMS silence detection, and WAV encoding**

  Create `tests/audio/pcm-recorder.test.ts` verifying:
  1. `float32ToInt16Pcm` clamps `[-1, 1]` accurately to signed 16-bit PCM.
  2. `isUtteranceTooQuietOrShort` flags `< 0.5s` or near-zero RMS audio as empty/silent (`true`) and accepts audible speech (`false`).
  3. `encodeWavFromInt16` outputs a valid 44-byte RIFF/WAVE PCM header matching payload byte length.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/audio/pcm-recorder.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Implement PCM worklet/recorder, Live WS client with fallback, landing page, and `/intake` UI Steps 1–4**

  Build `/` (landing + role links + non-diagnostic safety notice) and `/intake` (`Language -> Consent -> Voice Complaint -> One-by-one Follow-ups`) with `>= 72px` mic button, explicit `Ready / Listening / Processing / Error` indicators, persistent `"New Patient / Reset"` kiosk button, and `EmergencyAlertBanner` (`108` / `112` + Express Finish + Stop & Seek Help). Ensure audio buffers stay only in RAM and clear on cancel/reset.

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/audio/pcm-recorder.test.ts`
  Expected: PASS (3 passed).
  Commit: `git add public/audio/ src/lib/audio/ src/components/ src/app/page.tsx src/app/intake/ tests/audio/ && git commit -m "feat: add 16kHz PCM capture, Live STT client with fallback, and patient intake steps 1-4"`

---

## Part 3 — Patient Meaning Verification, Read-Back & Idempotent Submission

### Task 6: Edit, TTS Read-Back & Idempotent Confirm Routes + Step 5–6 UI

**Files:**
- Create: `src/app/api/intake/edit/route.ts`
- Create: `src/app/api/intake/tts/route.ts`
- Create: `src/app/api/consultations/[id]/confirm/route.ts`
- Create: `src/components/intake/ReviewEditStep.tsx`
- Create: `src/components/intake/ConfirmSubmitStep.tsx`
- Modify: `src/components/intake/PatientIntakeFlow.tsx`
- Test: `tests/api/verification-and-confirm.test.ts`

**Interfaces:**
- Consumes: `src/lib/db/repository.ts`, `src/lib/auth/patient-session.ts`, `src/lib/ai/gemini-intake.ts`
- Produces: Step 5 (`ReviewEditStep`) and Step 6 (`ConfirmSubmitStep`) wired into `PatientIntakeFlow.tsx` plus `/api/intake/edit`, `/api/intake/tts`, and `/api/consultations/[id]/confirm`.

- [ ] **Step 1: Write the failing test for edits, correction history preservation, emergency flag re-evaluation, TTS WAV response, and idempotent confirmation**

  Create `tests/api/verification-and-confirm.test.ts` covering:
  1. `POST /api/intake/edit` preserves `original_transcript` and `original_answer`, updates `edited_*`, logs `correction_history`, updates `translated_summaries[patient_language]`, and clears `emergency_flag_detected` when a mis-transcribed emergency phrase is edited out.
  2. `POST /api/intake/tts` returns `200` with `Content-Type: audio/wav` for active draft.
  3. `POST /api/consultations/[id]/confirm` locks `status = 'submitted'`, sets `patient_confirmed = true`, clears `vaanidoc_session` cookie, and returns `{ consultationCode, status: 'submitted', submittedAt }`.
  4. Re-sending `POST /api/consultations/[id]/confirm` with the same `idempotencyKey` (after cookie or via idempotency key lookup) returns `200` with the identical receipt without creating duplicate records; sending `/api/intake/edit` after confirm fails with `409`.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/api/verification-and-confirm.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Implement `/edit`, `/tts`, `/confirm`, `ReviewEditStep.tsx`, and `ConfirmSubmitStep.tsx`**

  Wire Step 5 (editable transcript + individual follow-up answers via text or voice re-record + live updated preview) and Step 6 (patient-language summary, `"Listen to Summary"` audio player via `/api/intake/tts` with polite failure fallback, `"Edit answers"` link back to Step 5, `"Confirm & Send to Doctor"` button generating persistent `?submitted=VD-XXXXXX` receipt).

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/api/verification-and-confirm.test.ts`
  Expected: PASS (4 passed).
  Commit: `git add src/app/api/intake/edit/ src/app/api/intake/tts/ src/app/api/consultations/\[id\]/ src/components/intake/ tests/api/verification-and-confirm.test.ts && git commit -m "feat: add patient verification, correction tracking, TTS read-back, and idempotent confirmation"`

---

## Part 4 — Doctor Portal, API Documentation & Full Verification

### Task 7: Doctor Auth, API Routes & Doctor Review Workspace

**Files:**
- Create: `src/lib/auth/doctor-session.ts`
- Create: `src/app/api/doctor/login/route.ts`
- Create: `src/app/api/doctor/logout/route.ts`
- Create: `src/app/api/doctor/consultations/route.ts`
- Create: `src/app/api/doctor/consultations/[id]/route.ts`
- Create: `src/app/api/doctor/consultations/[id]/notes/route.ts`
- Create: `src/app/api/doctor/preferences/route.ts`
- Create: `src/components/doctor/ConsultationDetailView.tsx`
- Create: `src/app/doctor/login/page.tsx`, `src/app/doctor/page.tsx`, `src/app/doctor/consultations/[id]/page.tsx`
- Test: `tests/api/doctor-routes.test.ts`

**Interfaces:**
- Consumes: `src/lib/db/repository.ts`, `src/lib/ai/gemini-intake.ts`, `src/lib/env.ts`
- Produces: `requireAuthenticatedDoctor()` and all `/api/doctor/*` endpoints + `/doctor/login`, `/doctor`, `/doctor/consultations/[id]`.

- [ ] **Step 1: Write the failing test for doctor auth isolation, preferred-language translation caching, audit logging, and clinical notes**

  Create `tests/api/doctor-routes.test.ts` asserting:
  1. `GET /api/doctor/consultations` returns `401` when unauthenticated.
  2. Authenticated doctor sees submitted/reviewed consultations for their `clinic_id` ordered chronologically (`created_at DESC`) even when `emergency_flag_detected === true` (no autonomous triage reordering), and receives `404` for a different clinic's consultation.
  3. `PATCH /api/doctor/preferences` updates `preferred_language` (`'en'|'hi'|'mr'`), and `GET /api/doctor/consultations/[id]` generates/caches `translated_summaries[preferred_language]` and appends a `doctor_view` audit log entry.
  4. `POST /api/doctor/consultations/[id]/notes` stores independent clinical note in `doctor_notes` and marks `status = 'reviewed'` when requested without mutating `structured_summary` or `original_transcript`.

- [ ] **Step 2: Run test to verify it fails**

  Run: `npx vitest run tests/api/doctor-routes.test.ts`
  Expected: FAIL with module not found.

- [ ] **Step 3: Implement doctor auth helper, `/api/doctor/*` routes, and Doctor Portal UI**

  Ensure `/doctor/consultations/[id]` visually separates **Patient-Reported Summary (Not a diagnosis)** (with tri-state badges, source-quote chips, uncertainty alerts, and non-triage urgent banner), **Original Transcript & Correction History**, and **Doctor Clinical Notes & Review Sign-off** in a dedicated bordered card.

- [ ] **Step 4: Run test to verify it passes, then commit**

  Run: `npx vitest run tests/api/doctor-routes.test.ts`
  Expected: PASS (4 passed).
  Commit: `git add src/lib/auth/doctor-session.ts src/app/api/doctor/ src/app/doctor/ src/components/doctor/ tests/api/doctor-routes.test.ts && git commit -m "feat: add authenticated doctor dashboard, preferred-language summary, and clinical notes"`

---

### Task 8: `API_DOCUMENTATION.md`, 10-Case PRD Test Suite & Final Build Gate

**Files:**
- Create: `API_DOCUMENTATION.md`
- Create: `README.md`
- Create: `tests/e2e/prd-10-cases.test.ts`

**Interfaces:**
- Consumes: All route handlers in `src/app/api/**` and repository/AI modules.
- Produces: Complete endpoint docs (`document_api` style: endpoint, auth, Zod request schema, 200/4xx/5xx examples, cURL snippets), concise `README.md`, and 10-case PRD test matrix.

- [ ] **Step 1: Write the 10-case PRD Section 15 validation test suite**

  Create `tests/e2e/prd-10-cases.test.ts` covering all 10 PRD validation scenarios end-to-end through the Next.js route handlers (in Demo Mode / mocked Gemini transport):
  1. Pure Marathi intake preserved verbatim + translated.
  2. Pure Hindi intake preserved verbatim + translated.
  3. Accented/rapid Marathi-Hindi input -> uncertainty handled cleanly.
  4. Silent / noisy empty recording rejected cleanly before STT.
  5. Mixed Marathi/Hindi/English code-switched complaint preserved without silent erasure.
  6. Vague complaint triggers one-at-a-time approved follow-ups + uncertainty flag.
  7. `"no"` vs `"unknown"` vs `"not_reported"` tri-state fields represented distinctly.
  8. Patient text/voice correction preserves `original_*`, records `correction_history`, updates summary.
  9. Fallback unary transcription succeeds when live WS fails, and honest error returned on API failure without claiming submission.
  10. Duplicate confirm with same `idempotencyKey` returns single `VD-XXXXXX` submission, visible in `/api/doctor/consultations` and reviewable by authenticated doctor.

- [ ] **Step 2: Generate `API_DOCUMENTATION.md` and `README.md`**

  Scan every route under `src/app/api/` and document method, path, auth cookie/session requirements, Zod schemas, 200/400/401/404/409/500 responses, and cURL examples in `API_DOCUMENTATION.md`. Add concise setup, env vars, `scripts/seed-doctor.ts` usage, and verification commands to `README.md`.

- [ ] **Step 3: Run full verification gate (`vitest`, `tsc`, `lint`, `build`)**

  Run: `npx vitest run && npm run typecheck && npm run lint && npm run build`
  Expected: All unit/integration/10-case tests pass (`exit 0`), zero TypeScript errors, zero lint errors, production Next.js build succeeds.

- [ ] **Step 4: Commit final docs and verification suite**

  Commit: `git add API_DOCUMENTATION.md README.md tests/e2e/ && git commit -m "docs: add API documentation, setup README, and 10-case PRD validation suite"`
