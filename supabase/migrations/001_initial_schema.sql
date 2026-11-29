-- VaaniDoc MVP Initial Schema & Row Level Security
create extension if not exists "pgcrypto";

create table if not exists public.clinics (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

insert into public.clinics (id, name)
values ('default-clinic', 'VaaniDoc Outpatient Clinic')
on conflict (id) do nothing;

create table if not exists public.doctor_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  clinic_id text not null references public.clinics(id),
  full_name text not null,
  preferred_language text not null default 'en' check (preferred_language in ('en', 'hi', 'mr')),
  created_at timestamptz not null default now()
);

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  consultation_code text not null unique,
  clinic_id text not null references public.clinics(id),
  session_token_hash text not null,
  patient_language text not null check (patient_language in ('mr', 'hi', 'en')),
  consent_given boolean not null default false check (consent_given = true),
  consent_timestamp timestamptz not null,
  status text not null default 'draft' check (status in ('draft', 'submitted', 'reviewed')),
  original_transcript text not null default '',
  edited_transcript text not null default '',
  english_translation text not null default '',
  uncertain_segments jsonb not null default '[]'::jsonb,
  emergency_flag_detected boolean not null default false,
  structured_summary jsonb not null default '{}'::jsonb,
  patient_summary jsonb,
  translated_summaries jsonb not null default '{}'::jsonb,
  idempotency_key text unique,
  patient_confirmed boolean not null default false,
  patient_confirmed_at timestamptz,
  reviewed_at timestamptz,
  reviewed_by uuid references public.doctor_profiles(user_id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_consultations_clinic_status_created
  on public.consultations (clinic_id, status, created_at desc);

create index if not exists idx_consultations_token_hash
  on public.consultations (session_token_hash)
  where status = 'draft';

create table if not exists public.consultation_answers (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  question_id text not null,
  question_text_patient_lang text not null,
  question_text_en text not null,
  answer_status text not null check (answer_status in ('reported', 'no', 'unknown', 'not_reported')),
  original_answer text not null default '',
  edited_answer text not null default '',
  english_translation text not null default '',
  uncertain boolean not null default false,
  uncertainty_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (consultation_id, question_id)
);

create table if not exists public.correction_history (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  target_type text not null check (target_type in ('transcript', 'answer')),
  target_key text not null,
  previous_text text not null,
  new_text text not null,
  edit_source text not null check (edit_source in ('text', 'voice')),
  created_at timestamptz not null default now()
);

create table if not exists public.doctor_notes (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  doctor_user_id uuid not null references public.doctor_profiles(user_id),
  note_text text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid references public.consultations(id) on delete set null,
  actor_type text not null check (actor_type in ('patient', 'doctor', 'system')),
  actor_id text not null,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security across all tables (anon gets ZERO direct access)
alter table public.clinics enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.consultations enable row level security;
alter table public.consultation_answers enable row level security;
alter table public.correction_history enable row level security;
alter table public.doctor_notes enable row level security;
alter table public.audit_logs enable row level security;

-- Doctor policies (authenticated users present in doctor_profiles for matching clinic_id)
drop policy if exists "doctors_read_own_profile" on public.doctor_profiles;
create policy "doctors_read_own_profile"
  on public.doctor_profiles for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "doctors_update_own_profile" on public.doctor_profiles;
create policy "doctors_update_own_profile"
  on public.doctor_profiles for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "doctors_read_clinic_consultations" on public.consultations;
create policy "doctors_read_clinic_consultations"
  on public.consultations for select
  to authenticated
  using (
    status in ('submitted', 'reviewed')
    and exists (
      select 1 from public.doctor_profiles dp
      where dp.user_id = auth.uid() and dp.clinic_id = consultations.clinic_id
    )
  );

drop policy if exists "doctors_update_clinic_review_status" on public.consultations;
create policy "doctors_update_clinic_review_status"
  on public.consultations for update
  to authenticated
  using (
    status in ('submitted', 'reviewed')
    and exists (
      select 1 from public.doctor_profiles dp
      where dp.user_id = auth.uid() and dp.clinic_id = consultations.clinic_id
    )
  )
  with check (
    exists (
      select 1 from public.doctor_profiles dp
      where dp.user_id = auth.uid() and dp.clinic_id = consultations.clinic_id
    )
  );

drop policy if exists "doctors_read_clinic_answers" on public.consultation_answers;
create policy "doctors_read_clinic_answers"
  on public.consultation_answers for select
  to authenticated
  using (
    exists (
      select 1 from public.consultations c
      join public.doctor_profiles dp on dp.clinic_id = c.clinic_id
      where c.id = consultation_answers.consultation_id
        and c.status in ('submitted', 'reviewed')
        and dp.user_id = auth.uid()
    )
  );

drop policy if exists "doctors_read_clinic_corrections" on public.correction_history;
create policy "doctors_read_clinic_corrections"
  on public.correction_history for select
  to authenticated
  using (
    exists (
      select 1 from public.consultations c
      join public.doctor_profiles dp on dp.clinic_id = c.clinic_id
      where c.id = correction_history.consultation_id
        and c.status in ('submitted', 'reviewed')
        and dp.user_id = auth.uid()
    )
  );

drop policy if exists "doctors_read_clinic_notes" on public.doctor_notes;
create policy "doctors_read_clinic_notes"
  on public.doctor_notes for select
  to authenticated
  using (
    exists (
      select 1 from public.consultations c
      join public.doctor_profiles dp on dp.clinic_id = c.clinic_id
      where c.id = doctor_notes.consultation_id
        and dp.user_id = auth.uid()
    )
  );

drop policy if exists "doctors_insert_clinic_notes" on public.doctor_notes;
create policy "doctors_insert_clinic_notes"
  on public.doctor_notes for insert
  to authenticated
  with check (
    doctor_user_id = auth.uid()
    and exists (
      select 1 from public.consultations c
      join public.doctor_profiles dp on dp.clinic_id = c.clinic_id
      where c.id = doctor_notes.consultation_id
        and c.status in ('submitted', 'reviewed')
        and dp.user_id = auth.uid()
    )
  );
