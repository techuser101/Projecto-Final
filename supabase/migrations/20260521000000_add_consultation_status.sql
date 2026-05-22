-- Add consultation_status column to appointments for video call lifecycle
ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS consultation_status TEXT;

-- Allow doctors to update consultation_status on their own appointments
CREATE POLICY IF NOT EXISTS "Doctors can update consultation status" ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id = auth.uid()
  )
  WITH CHECK (
    public.has_role(auth.uid(), 'medico')
    AND doctor_id = auth.uid()
  );

-- Allow patients to update consultation_status on their own appointments
CREATE POLICY IF NOT EXISTS "Patients can update consultation status" ON public.appointments
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = patient_id
  )
  WITH CHECK (
    auth.uid() = patient_id
  );
