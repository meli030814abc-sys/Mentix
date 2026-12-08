-- ============================================================================
-- MENTIX - Migración 002: Banco de Preguntas, Evaluaciones e Intentos
-- Estrategia: Expand-Migrate-Contract (Idempotente)
-- Regla Crítica: Separación de question_options (pública) y question_answer_keys (privada)
-- ============================================================================

-- 1. Bancos de Preguntas
CREATE TABLE IF NOT EXISTS public.question_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  owner_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Preguntas Reutilizables
CREATE TABLE IF NOT EXISTS public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bank_id UUID NOT NULL REFERENCES public.question_banks(id) ON DELETE RESTRICT,
  question_type TEXT NOT NULL DEFAULT 'multiple_choice'
    CHECK (question_type IN ('multiple_choice', 'true_false', 'open_text', 'poll')),
  difficulty TEXT NOT NULL DEFAULT 'medium'
    CHECK (difficulty IN ('easy', 'medium', 'hard')),
  created_by TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Versiones Inmutables de Preguntas
CREATE TABLE IF NOT EXISTS public.question_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  version_number INTEGER NOT NULL DEFAULT 1 CHECK (version_number >= 1),
  prompt_text TEXT NOT NULL,
  media_url TEXT,
  points INTEGER NOT NULL DEFAULT 1000 CHECK (points >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (question_id, version_number)
);

-- 4. Opciones Públicas (Visibles al estudiante durante el examen)
CREATE TABLE IF NOT EXISTS public.question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_version_id UUID NOT NULL REFERENCES public.question_versions(id) ON DELETE RESTRICT,
  option_order INTEGER NOT NULL,
  option_text TEXT NOT NULL,
  UNIQUE (question_version_id, option_order)
);

-- 5. Clave de Respuesta Privada (NUNCA visible al estudiante)
CREATE TABLE IF NOT EXISTS public.question_answer_keys (
  question_version_id UUID PRIMARY KEY REFERENCES public.question_versions(id) ON DELETE RESTRICT,
  correct_option_id UUID REFERENCES public.question_options(id) ON DELETE RESTRICT,
  accepted_text_answers JSONB,
  explanation TEXT
);

-- 6. Exámenes y Versiones
CREATE TABLE IF NOT EXISTS public.exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  created_by TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.exam_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_id UUID NOT NULL REFERENCES public.exams(id) ON DELETE RESTRICT,
  version_number INTEGER NOT NULL DEFAULT 1,
  time_limit_seconds INTEGER NOT NULL DEFAULT 1200 CHECK (time_limit_seconds > 0),
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  UNIQUE (exam_id, version_number)
);

CREATE TABLE IF NOT EXISTS public.exam_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  exam_version_id UUID NOT NULL REFERENCES public.exam_versions(id) ON DELETE RESTRICT,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  access_code TEXT,
  max_attempts INTEGER NOT NULL DEFAULT 1 CHECK (max_attempts >= 1),
  opens_at TIMESTAMPTZ,
  closes_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Intentos, Respuestas y Resultados
CREATE TABLE IF NOT EXISTS public.exam_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id UUID NOT NULL REFERENCES public.exam_assignments(id) ON DELETE RESTRICT,
  student_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'in_progress'
    CHECK (status IN ('in_progress', 'submitted', 'graded', 'expired')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL,
  submitted_at TIMESTAMPTZ
);

ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS assignment_id UUID REFERENCES public.exam_assignments(id) ON DELETE RESTRICT;
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS student_profile_id TEXT REFERENCES public.profiles(id) ON DELETE RESTRICT;

CREATE TABLE IF NOT EXISTS public.student_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id TEXT NOT NULL REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
  question_version_id UUID NOT NULL REFERENCES public.question_versions(id) ON DELETE RESTRICT,
  selected_option_id UUID REFERENCES public.question_options(id) ON DELETE RESTRICT,
  open_answer_text TEXT,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_version_id)
);

CREATE TABLE IF NOT EXISTS public.exam_results (
  attempt_id TEXT PRIMARY KEY REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
  score NUMERIC(8,2) NOT NULL DEFAULT 0,
  max_score NUMERIC(8,2) NOT NULL DEFAULT 0,
  percentage NUMERIC(5,2) NOT NULL DEFAULT 0,
  graded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  graded_by TEXT NOT NULL DEFAULT 'system'
);

-- Índices para concurrencia y consultas frecuentes
CREATE INDEX IF NOT EXISTS idx_exam_attempts_student ON public.exam_attempts(student_profile_id, assignment_id);
CREATE INDEX IF NOT EXISTS idx_student_answers_attempt ON public.student_answers(attempt_id);

-- RLS Estricto
ALTER TABLE public.question_banks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_answer_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_results ENABLE ROW LEVEL SECURITY;

-- Denegación explícita de claves de respuesta a estudiantes (solo docentes/admins de la institución)
DROP POLICY IF EXISTS "answer_keys_teacher_only" ON public.question_answer_keys;
CREATE POLICY "answer_keys_teacher_only" ON public.question_answer_keys
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.question_versions qv
      JOIN public.questions q ON q.id = qv.question_id
      JOIN public.question_banks qb ON qb.id = q.bank_id
      JOIN public.institution_members im ON im.institution_id = qb.institution_id
      JOIN public.profiles p ON p.id = im.profile_id
      WHERE qv.id = question_answer_keys.question_version_id
        AND p.auth_user_id = auth.uid()
        AND im.member_role IN ('admin', 'teacher')
        AND im.is_active = true
    )
  );
