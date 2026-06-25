ALTER TABLE public.appointments
  ADD COLUMN IF NOT EXISTS dependent_id UUID REFERENCES public.dependents(id) ON DELETE SET NULL;

ALTER TABLE public.triage_conversations
  ADD COLUMN IF NOT EXISTS dependent_id UUID REFERENCES public.dependents(id) ON DELETE SET NULL;

CREATE POLICY "Family can view appointments for their dependents"
  ON public.appointments
  FOR SELECT
  USING (
    dependent_id IN (
      SELECT id FROM public.dependents WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Family can insert appointments for their dependents"
  ON public.appointments
  FOR INSERT
  WITH CHECK (
    dependent_id IN (
      SELECT id FROM public.dependents WHERE owner_id = auth.uid()
    )
  );

CREATE POLICY "Family can view triage for their dependents"
  ON public.triage_conversations
  FOR SELECT
  USING (
    dependent_id IN (
      SELECT id FROM public.dependents WHERE owner_id = auth.uid()
    )
  );
