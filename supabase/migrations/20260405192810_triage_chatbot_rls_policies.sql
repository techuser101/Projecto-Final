-- RLS policies for triage chatbot flow

-- Doctors can manage appointments (for triage-booked appointments)
CREATE POLICY "Doctors can manage appointments" ON public.appointments
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'medico'))
  WITH CHECK (public.has_role(auth.uid(), 'medico'));

-- Enable realtime for appointments (doctor sees triage bookings live)
ALTER PUBLICATION supabase_realtime ADD TABLE public.appointments;

-- Patients can insert appointments (existing policy already covers this,
-- but we also want patients to be able to insert without doctor_id for triage flow)
-- The policy "Patients can create appointments" already exists in the initial migration
