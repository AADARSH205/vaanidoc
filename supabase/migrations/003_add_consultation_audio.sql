-- 003: Consent-scoped intake audio ("hear the patient's own voice")
--
-- The opening complaint recording is stored beside the consultation so the
-- clinician can hear the patient's own words, not only a translation.
-- Audio is never embedded in list payloads; it is fetched on demand by the
-- authenticated clinic through /api/doctor/consultations/[id]/audio.

create table if not exists public.consultation_audio (
  consultation_id uuid primary key references public.consultations(id) on delete cascade,
  audio_base64 text not null,
  mime_type text not null default 'audio/wav',
  duration_ms integer not null default 0,
  created_at timestamptz not null default now()
);

-- Cheap availability flag so queue/detail reads never need to touch the audio blob.
alter table public.consultations
  add column if not exists intake_audio_duration_ms integer;

alter table public.consultation_audio enable row level security;

-- Clinicians may read audio for their own clinic's submitted/reviewed cases.
-- Server routes use the service role and enforce the same check in application code.
drop policy if exists "doctors_read_clinic_audio" on public.consultation_audio;
create policy "doctors_read_clinic_audio"
  on public.consultation_audio for select
  to authenticated
  using (
    exists (
      select 1 from public.consultations c
      join public.doctor_profiles dp on dp.clinic_id = c.clinic_id
      where c.id = consultation_audio.consultation_id
        and c.status in ('submitted', 'reviewed')
        and dp.user_id = auth.uid()
    )
  );
