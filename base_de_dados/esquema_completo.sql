-- ============================================================
-- Clínica Global Diagnostic — Esquema da Base de Dados
-- PostgreSQL 15+
-- Projeto final de telemedicina (Luanda, Angola)
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Papéis dos utilizadores
CREATE TYPE public.papel_utilizador AS ENUM ('paciente', 'medico', 'admin', 'familia');

-- Contas de acesso (autenticação)
CREATE TABLE public.utilizadores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  palavra_passe_hash TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Perfis públicos
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  name TEXT,
  email TEXT,
  phone TEXT,
  birthdate DATE,
  avatar_url TEXT,
  specialty TEXT,
  plan TEXT NOT NULL DEFAULT 'basico',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Papéis associados a cada conta
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  role public.papel_utilizador NOT NULL,
  UNIQUE (user_id, role)
);

-- Dependentes do agregado familiar
CREATE TABLE public.dependents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  relation TEXT NOT NULL,
  birthdate DATE,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Consultas médicas
CREATE TABLE public.appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  doctor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  dependent_id UUID REFERENCES public.dependents(id) ON DELETE SET NULL,
  specialty TEXT NOT NULL DEFAULT 'Clínica Geral',
  appointment_date TIMESTAMPTZ NOT NULL,
  type TEXT NOT NULL DEFAULT 'Presencial',
  status TEXT NOT NULL DEFAULT 'agendada',
  consultation_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_appointments_patient ON public.appointments(patient_id);
CREATE INDEX idx_appointments_doctor ON public.appointments(doctor_id);
CREATE INDEX idx_appointments_data ON public.appointments(appointment_date);

-- Sessões de triagem (resumo)
CREATE TABLE public.triage_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  dependent_id UUID REFERENCES public.dependents(id) ON DELETE SET NULL,
  symptoms TEXT,
  ai_summary JSONB,
  urgency_level TEXT DEFAULT 'baixo',
  recommended_specialty TEXT,
  is_emergency BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'em_andamento',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Histórico de conversas da triagem
CREATE TABLE public.triage_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  session_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_triage_conv_paciente_sessao ON public.triage_conversations(patient_id, session_id);

-- Mensagens entre utilizadores
CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_participantes ON public.messages(sender_id, receiver_id);

-- Ficheiros médicos
CREATE TABLE public.medical_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'exam',
  description TEXT,
  uploaded_by UUID REFERENCES public.utilizadores(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Videochamadas
CREATE TABLE public.video_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  appointment_id UUID REFERENCES public.appointments(id) ON DELETE CASCADE,
  room_url TEXT NOT NULL,
  room_name TEXT NOT NULL,
  patient_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  doctor_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'waiting',
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Notificações
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.utilizadores(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_utilizador ON public.notifications(user_id, created_at DESC);

-- Função auxiliar para verificar papel
CREATE OR REPLACE FUNCTION public.tem_papel(_user_id UUID, _papel public.papel_utilizador)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _papel
  );
$$;

-- Atribuir papel paciente ao criar conta
CREATE OR REPLACE FUNCTION public.atribuir_papel_paciente()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'paciente');
  RETURN NEW;
END;
$$;

CREATE TRIGGER ao_criar_utilizador
  AFTER INSERT ON public.utilizadores
  FOR EACH ROW EXECUTE FUNCTION public.atribuir_papel_paciente();
