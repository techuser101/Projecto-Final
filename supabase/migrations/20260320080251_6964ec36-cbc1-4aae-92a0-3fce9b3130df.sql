-- Persist AI triage chat history per authenticated patient
CREATE TABLE IF NOT EXISTS public.ai_triage_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ai_triage_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Patients can view own AI triage messages"
ON public.ai_triage_messages
FOR SELECT
TO authenticated
USING (auth.uid() = patient_id);

CREATE POLICY "Patients can insert own AI triage messages"
ON public.ai_triage_messages
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = patient_id);

CREATE INDEX IF NOT EXISTS idx_ai_triage_messages_patient_created_at
ON public.ai_triage_messages (patient_id, created_at ASC);