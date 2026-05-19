-- Appointment workflow hardening:
-- - Doctors can see & claim unassigned appointments
-- - Patients can cancel their own appointments
-- - Add indexes for common filters
-- - Prevent double-booking per doctor/time for non-cancelled appointments

-- 1) Replace overly broad doctor policy (if present)
DROP POLICY IF EXISTS "Doctors can manage appointments" ON public.appointments;

-- 2) Doctors: view own OR unassigned
DROP POLICY IF EXISTS "Doctors can view own or unassigned appointments" ON public.appointments;
CREATE POLICY "Doctors can view own or unassigned appointments" ON public.appointments
  FOR SELECT TO authenticated
  USING (
    public.has_role(auth.uid(), 'medico')
    AND (doctor_id = auth.uid() OR doctor_id IS NULL)
  );

-- 3) Doctors: claim unassigned (set doctor_id)
DROP POLICY IF EXISTS "Doctors can claim unassigned appointments" ON public.appointments;
CREATE POLICY "Doctors can claim unassigned appointments" ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id IS NULL
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id = auth.uid()
  );

-- 4) Doctors: update own (e.g., mark concluded/cancelled)
DROP POLICY IF EXISTS "Doctors can update own appointments" ON public.appointments;
CREATE POLICY "Doctors can update own appointments" ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id = auth.uid()
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id = auth.uid()
  );

-- 5) Patients: cancel own
DROP POLICY IF EXISTS "Patients can cancel own appointments" ON public.appointments;
CREATE POLICY "Patients can cancel own appointments" ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = patient_id
    AND status = 'agendada'
  )
  WITH CHECK (
    auth.uid() = patient_id
    AND status = 'cancelada'
  );

-- 6) Indexes
CREATE INDEX IF NOT EXISTS idx_appointments_patient_id ON public.appointments(patient_id);
CREATE INDEX IF NOT EXISTS idx_appointments_doctor_id ON public.appointments(doctor_id);

-- Prevent multiple active bookings for the same doctor/time.
CREATE UNIQUE INDEX IF NOT EXISTS uniq_appointments_doctor_datetime_active
  ON public.appointments(doctor_id, appointment_date)
  WHERE doctor_id IS NOT NULL AND status <> 'cancelada';

