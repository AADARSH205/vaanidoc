# VaaniDoc

**Every patient heard, in their own voice.**  
Voice-first AI pre-consultation communication assistant for clinics and hospitals in India (Marathi, Hindi, English).

> **Safety Notice:** VaaniDoc supports pre-consultation communication only. It does **not** diagnose, prescribe, recommend treatment, or perform autonomous emergency triage.

## Stack

- **Frontend / Backend:** Next.js (App Router), React, TypeScript, Tailwind CSS
- **Voice & AI (`@google/genai`):** `gemini-3.5-transcribe-live` (ephemeral-token streaming STT), `gemini-3.5-flash-lite` with fallback `gemini-3.5-flash` / `gemini-4-hydrogen` (fallback transcription, non-diagnostic structured JSON extraction, doctor-language translation), `gemini-3.8-flash-tts` with fallback `gemini-3.8-flash-lite-tts` (summary read-back)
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
3. If using Live Supabase:
   - Apply `supabase/migrations/001_initial_schema.sql` in your Supabase SQL editor / CLI.
   - Seed a doctor account (and optionally 5 synthetic sample consultations):
     ```bash
     npm run seed:doctor
     npm run seed:demo
     ```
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

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for all 15 endpoint schemas and cURL examples.
