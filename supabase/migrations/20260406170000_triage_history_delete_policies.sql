-- Allow patients to delete their own triage chat history and triage summaries.
-- Required for triage history management in the patient UI.

DROP POLICY IF EXISTS "Patients can delete own triage conversations" ON public.triage_conversations;
CREATE POLICY "Patients can delete own triage conversations"
ON public.triage_conversations
FOR DELETE
TO authenticated
USING (auth.uid() = patient_id);

DROP POLICY IF EXISTS "Patients can delete own triage" ON public.triage_sessions;
CREATE POLICY "Patients can delete own triage"
ON public.triage_sessions
FOR DELETE
TO authenticated
USING (auth.uid() = patient_id);

CREATE INDEX IF NOT EXISTS idx_triage_sessions_patient_created_at
ON public.triage_sessions (patient_id, created_at DESC);
