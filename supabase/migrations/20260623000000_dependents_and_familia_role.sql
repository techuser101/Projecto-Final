-- Tabela de dependentes e papel familia (agregado familiar)

ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'familia';

CREATE TABLE IF NOT EXISTS public.dependents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  birthdate DATE NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.dependents ENABLE ROW LEVEL SECURITY;

CREATE POLICY IF NOT EXISTS "Owners can view own dependents"
  ON public.dependents FOR SELECT TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY IF NOT EXISTS "Owners can insert own dependents"
  ON public.dependents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY IF NOT EXISTS "Owners can update own dependents"
  ON public.dependents FOR UPDATE TO authenticated
  USING (auth.uid() = owner_id);

CREATE POLICY IF NOT EXISTS "Owners can delete own dependents"
  ON public.dependents FOR DELETE TO authenticated
  USING (auth.uid() = owner_id);

CREATE INDEX IF NOT EXISTS idx_dependents_owner ON public.dependents(owner_id);
