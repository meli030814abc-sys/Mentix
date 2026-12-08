-- ============================================================================
-- MENTIX - Migración 005: Gestión Académica, Certificación, Interacción y Auditoría
-- Dominios: 03 (Académica), 09 (Certificación/Gamificación), 10 (Live), 12 (Auditoría)
-- ============================================================================

-- 1. Gestión Académica (Dominio 03)
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  subject_id TEXT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  academic_period TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, code)
);

CREATE TABLE IF NOT EXISTS public.course_teachers (
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  teacher_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, teacher_profile_id)
);

CREATE TABLE IF NOT EXISTS public.course_students (
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE RESTRICT,
  student_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'withdrawn')),
  PRIMARY KEY (course_id, student_profile_id)
);

-- 2. Certificación y Gamificación (Dominio 09)
CREATE TABLE IF NOT EXISTS public.badges (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  icon_url TEXT,
  criteria JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.user_badges (
  profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  badge_id TEXT NOT NULL REFERENCES public.badges(id) ON DELETE RESTRICT,
  awarded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, badge_id)
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  attempt_id TEXT REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
  verification_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Interacción en Tiempo Real (Dominio 10)
CREATE TABLE IF NOT EXISTS public.live_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  host_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  pin TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'active', 'finished')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- 4. Auditoría y Gobierno (Dominio 12)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT REFERENCES public.institutions(id) ON DELETE RESTRICT,
  actor_profile_id TEXT REFERENCES public.profiles(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_institution ON public.courses(institution_id);
CREATE INDEX IF NOT EXISTS idx_certificates_profile ON public.certificates(profile_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_inst_created ON public.audit_logs(institution_id, created_at DESC);

-- Habilitar RLS
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
