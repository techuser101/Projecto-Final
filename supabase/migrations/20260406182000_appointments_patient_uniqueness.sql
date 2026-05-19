-- Prevent duplicate active appointments for same patient and time.
-- This closes race conditions where client-side checks alone are insufficient.

CREATE UNIQUE INDEX IF NOT EXISTS uniq_appointments_patient_datetime_active
  ON public.appointments(patient_id, appointment_date)
  WHERE status <> 'cancelada';
