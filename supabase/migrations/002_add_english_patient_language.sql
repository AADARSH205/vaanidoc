-- Enable English ('en') alongside Marathi ('mr') and Hindi ('hi') for patient intake
alter table public.consultations
  drop constraint if exists consultations_patient_language_check;

alter table public.consultations
  add constraint consultations_patient_language_check
  check (patient_language in ('mr', 'hi', 'en'));
