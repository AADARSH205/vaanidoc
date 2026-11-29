# VaaniDoc API Documentation

Base URL: `http://localhost:3000` (or deployed Next.js origin)

## Usage Guidelines & Authentication

- **Patient Session Auth (`vaanidoc_session`):** Created on `POST /api/consultations/start` after explicit patient consent (`consentGiven: true`). Stored as an `HttpOnly`, `SameSite=Lax` cookie containing a random token whose SHA-256 hash matches `consultations.session_token_hash` for a single `draft` consultation. Cleared automatically on `POST /api/consultations/[id]/confirm` and `POST /api/consultations/reset`.
- **Doctor Auth:** Uses Supabase Auth SSR session cookies in Live Mode, or the `HttpOnly` `vaanidoc_demo_doctor` signed cookie in Demo Mode (`POST /api/doctor/login`). Every doctor endpoint restricts access to `doctor_profiles.clinic_id`.
- **Error Format:**
  - Validation / Malformed JSON (`400`): `{ "error": "Invalid request payload" | "Invalid JSON request body", "details"?: { "<field>": ["..."] } }`
  - Auth/Session errors (`401` / `403`): `{ "error": "..." }`
  - Missing resource (`404`): `{ "error": "Consultation not found." }`
  - Locked/Post-submit mutation (`409`): `{ "error": "Consultation has already been submitted and cannot be modified." }`
  - Rate limit exceeded (`429`): `{ "error": "Too many requests. Please wait before retrying." }` (with `Retry-After` header)
- **Property Sanitization:** Server-only fields (`session_token_hash`, `idempotency_key`) are omitted from all JSON responses.
- **Filtering & Ordering (`GET /api/doctor/consultations`):** Supports `?status=all|submitted|reviewed` and `?q=<search>`. Always ordered chronologically (`created_at DESC`) with no autonomous triage re-ranking.

---

## Patient Intake Endpoints

### 1. `POST /api/consultations/start`
Records patient consent and opens a new draft consultation.

- **Auth:** None (issues `Set-Cookie: vaanidoc_session=...; HttpOnly`)
- **Request Body (`application/json`):**
  - `patientLanguage` (`"mr" | "hi"`, required)
  - `consentGiven` (`true`, required)
  - `clinicId` (`string`, optional, default `"default-clinic"`, validated against `ALLOWED_CLINIC_IDS`)
- **Responses:**
  - `201 Created`:
    ```json
    {
      "consultationId": "8f29e0a1-...",
      "consultationCode": "VD-A4K92P",
      "patientLanguage": "mr",
      "consentTimestamp": "2026-11-29T09:20:00.000Z"
    }
    ```
  - `400 Bad Request`: Missing or `false` `consentGiven`, or unsupported language.
- **cURL:**
  ```bash
  curl -i -X POST http://localhost:3000/api/consultations/start \
    -H "Content-Type: application/json" \
    -d '{"patientLanguage":"mr","consentGiven":true}'
  ```

### 2. `GET /api/consultations/current`
Hydrates an active `draft` consultation on browser reload (returns `activeDraft: null` if none).

- **Auth:** Optional `vaanidoc_session` cookie
- **Responses:**
  - `200 OK`: `{ "activeDraft": { ... } | null, "nextQuestion": { ... } | null, "isDemoMode": true }`
- **cURL:**
  ```bash
  curl -b cookies.txt http://localhost:3000/api/consultations/current
  ```

### 3. `POST /api/consultations/reset`
Clears the active patient draft cookie (`vaanidoc_session`) for shared clinic kiosk/tablet handoff.

- **Auth:** None
- **Responses:** `200 OK`: `{ "reset": true }` (`Set-Cookie: vaanidoc_session=; Max-Age=0`)
- **cURL:**
  ```bash
  curl -i -X POST http://localhost:3000/api/consultations/reset
  ```

### 4. `POST /api/live/token`
Mints a constrained, short-lived ephemeral token for browser WebSocket connection to `gemini-3.5-transcribe-live` (`v1alpha`).

- **Auth:** Required `vaanidoc_session` (must belong to active `draft`)
- **Responses:**
  - `200 OK`: `{ "demoMode": false, "token": "auth_tokens/...", "expiresAt": "...", "model": "gemini-3.5-transcribe-live" }`
  - `401 Unauthorized`: Missing/expired/submitted session cookie.
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/live/token
  ```

### 5. `POST /api/intake/transcribe`
Fallback unary audio transcription (`gemini-3.5-flash-lite` with fallback `gemini-3.5-flash` / `gemini-4-hydrogen`) when live WebSocket streaming fails.

- **Auth:** Required `vaanidoc_session` (active `draft`)
- **Request Body:** `{ "audioBase64": "<base64 <= 10MB>", "mimeType": "audio/wav"|"audio/webm"|"audio/ogg"|"audio/mp4"|"audio/mpeg", "patientLanguage": "mr" | "hi" }`
- **Responses:**
  - `200 OK`: `{ "transcript": "तीन दिवसांपासून ताप आहे.", "uncertainSegments": [] }`
  - `400 Bad Request`: Empty `audioBase64` (`< 8` chars) or invalid schema.
  - `401 Unauthorized`: Invalid/missing session.
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/intake/transcribe \
    -H "Content-Type: application/json" \
    -d '{"audioBase64":"UklGRgAA...","mimeType":"audio/wav","patientLanguage":"mr"}'
  ```

### 6. `POST /api/intake/analyze`
Saves initial transcript or follow-up answer, generates non-diagnostic structured tri-state summary (`reported | no | unknown | not_reported`), checks emergency red flags, and selects one clinician-approved follow-up question.

- **Auth:** Required `vaanidoc_session` (active `draft`)
- **Request Body:** `{ "consultationId": "<uuid>", "transcript"?: string, "answer"?: { "questionId": QuestionId, "answerText": string, "answerStatus"?: "reported"|"no"|"unknown"|"not_reported" } }`
- **Responses:**
  - `200 OK`: `{ "detail": { ... }, "nextQuestion": { "id": "duration", "topicLabel": "...", "promptPatientLang": "...", "promptEn": "..." } | null }`
  - `400 Bad Request`, `401 Unauthorized`, `404 Not Found`, `409 Conflict` (already submitted).
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/intake/analyze \
    -H "Content-Type: application/json" \
    -d '{"consultationId":"<uuid>","transcript":"तीन दिवसांपासून ताप आणि घशात दुखत आहे."}'
  ```

### 7. `POST /api/intake/edit`
Applies a patient text or voice correction to `edited_transcript` or `edited_answer`, preserves `original_*`, appends `correction_history`, and recomputes summary + emergency flags.

- **Auth:** Required `vaanidoc_session` (active `draft`)
- **Request Body:** `{ "consultationId": "<uuid>", "targetType": "transcript"|"answer", "targetKey": "main_transcript" (for transcript) | QuestionId (for answer), "newText": string, "editSource": "text"|"voice" }`
- **Responses:** `200 OK` `{ "detail": { ... }, "nextQuestion": ... }`; `400` / `401` / `404` / `409`.
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/intake/edit \
    -H "Content-Type: application/json" \
    -d '{"consultationId":"<uuid>","targetType":"transcript","targetKey":"main_transcript","newText":"चार दिवसांपासून ताप आहे.","editSource":"text"}'
  ```

### 8. `POST /api/intake/tts`
Synthesizes patient-language summary audio (`audio/wav`) using `gemini-3.8-flash-tts` (with fallback `gemini-3.8-flash-lite-tts`) for final summary read-back.

- **Auth:** Required `vaanidoc_session` (active `draft`)
- **Request Body:** `{ "consultationId": "<uuid>" }`
- **Responses:** `200 OK` (`Content-Type: audio/wav` binary stream); `400` / `401` / `404`.
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/intake/tts \
    -H "Content-Type: application/json" -d '{"consultationId":"<uuid>"}' --output summary.wav
  ```

### 9. `POST /api/consultations/[id]/confirm`
Explicitly confirms and locks the consultation (`status = 'submitted'`), clears `vaanidoc_session`, and guarantees idempotency via `idempotencyKey`.

- **Auth:** Required `vaanidoc_session` (or matching `idempotencyKey` on already-submitted consultation)
- **Request Body:** `{ "idempotencyKey": "<string >= 4 chars>" }`
- **Responses:**
  - `200 OK`: `{ "consultationId": "<uuid>", "consultationCode": "VD-A4K92P", "status": "submitted", "submittedAt": "2026-11-29T09:25:00.000Z" }`
  - `400` / `401` / `404` / `409` (different key on already-submitted record).
- **cURL:**
  ```bash
  curl -b cookies.txt -X POST http://localhost:3000/api/consultations/<uuid>/confirm \
    -H "Content-Type: application/json" -d '{"idempotencyKey":"confirm-1234"}'
  ```

---

## Doctor Portal Endpoints

### 10. `POST /api/doctor/login`
Authenticates an authorized clinic doctor (Supabase Auth in Live Mode, seeded credentials in Demo Mode).

- **Request Body:** `{ "email": string, "password": string }`
- **Responses:** `200 OK`: `{ "profile": { ... }, "demoMode": true }`; `401 Unauthorized`; `403 Forbidden` (user lacks `doctor_profiles` row).
- **cURL:**
  ```bash
  curl -c doc.txt -X POST http://localhost:3000/api/doctor/login \
    -H "Content-Type: application/json" -d '{"email":"doctor@vaanidoc.local","password":"vaanidoc-demo-pass"}'
  ```

### 11. `POST /api/doctor/logout`
Signs out the doctor session and clears cookies.
- **Responses:** `200 OK`: `{ "loggedOut": true }`

### 12. `GET /api/doctor/consultations`
Lists clinic-scoped submitted/reviewed consultations ordered chronologically (`created_at DESC`).

- **Auth:** Authenticated clinic doctor
- **Query Params:** `status` (`all | submitted | reviewed`), `q` (optional search string)
- **Responses:** `200 OK`: `{ "doctor": { ... }, "consultations": [...], "isDemoMode": true }`; `401 Unauthorized`.

### 13. `GET /api/doctor/consultations/[id]`
Fetches full consultation detail (preferred-language summary, preserved original transcript, English translation, Q&A, correction history, uncertainty flags, doctor notes) and appends an `audit_logs` view entry.

- **Auth:** Authenticated clinic doctor
- **Responses:** `200 OK`: `{ "doctor": { ... }, "detail": { ... }, "preferredSummary": { ... } }`; `401` / `404`.

### 14. `POST /api/doctor/consultations/[id]/notes`
Appends an independent clinical note and optionally transitions `status = 'reviewed'`.

- **Auth:** Authenticated clinic doctor
- **Request Body:** `{ "noteText": string, "markReviewed": boolean }`
- **Responses:** `200 OK`: `{ "detail": { ... } }`; `400` / `401` / `404`.

### 15. `PATCH /api/doctor/preferences`
Updates the doctor's saved `preferred_language` (`"en" | "hi" | "mr"`).

- **Auth:** Authenticated clinic doctor
- **Request Body:** `{ "preferredLanguage": "en" | "hi" | "mr" }`
- **Responses:** `200 OK`: `{ "profile": { ... } }`; `400` / `401`.
