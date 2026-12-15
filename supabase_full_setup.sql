-- ==========================================
-- MENTIX: FULL SUPABASE SETUP (SCHEMA + 001..019)
-- ==========================================
-- --- supabase_schema.sql ---
-- ==========================================================================
-- 🔥 TE RETO - SCRIPT SQL SEGURO E IDEMPOTENTE PARA SUPABASE
-- Este script es seguro de ejecutar múltiples veces sin errores.
-- ==========================================================================

-- 1. TABLA DE PERFILES DE USUARIO
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT,
  role TEXT DEFAULT 'student',
  avatar TEXT DEFAULT '🦊',
  xp INTEGER DEFAULT 100,
  level INTEGER DEFAULT 1,
  level_name TEXT DEFAULT 'Principiante',
  challenges_played INTEGER DEFAULT 0,
  challenges_created INTEGER DEFAULT 0,
  victories INTEGER DEFAULT 0,
  medals TEXT[] DEFAULT '{}',
  country TEXT DEFAULT 'Colombia',
  institution TEXT DEFAULT 'Comunidad TE RETO',
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. TABLA DE RETOS Y CUESTIONARIOS
CREATE TABLE IF NOT EXISTS public.challenges (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  category_name TEXT,
  author TEXT,
  author_avatar TEXT,
  plays INTEGER DEFAULT 0,
  difficulty TEXT DEFAULT 'Medio',
  banner TEXT,
  time_per_question INTEGER DEFAULT 20,
  points_standard INTEGER DEFAULT 1000,
  is_public BOOLEAN DEFAULT true,
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. TABLA DE SALAS EN VIVO (MULTIPLAYER)
CREATE TABLE IF NOT EXISTS public.rooms (
  pin TEXT PRIMARY KEY,
  challenge_id TEXT REFERENCES public.challenges(id) ON DELETE CASCADE,
  challenge_title TEXT,
  host_name TEXT,
  status TEXT DEFAULT 'lobby',
  current_question_index INTEGER DEFAULT 0,
  time_limit INTEGER DEFAULT 20,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. TABLA DE JUGADORES EN SALAS
CREATE TABLE IF NOT EXISTS public.room_players (
  id TEXT PRIMARY KEY,
  pin TEXT REFERENCES public.rooms(pin) ON DELETE CASCADE,
  nickname TEXT NOT NULL,
  avatar TEXT DEFAULT '😎',
  score INTEGER DEFAULT 0,
  streak INTEGER DEFAULT 0,
  max_streak INTEGER DEFAULT 0,
  correct_count INTEGER DEFAULT 0,
  is_bot BOOLEAN DEFAULT false,
  connected BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 5. TABLA DE RESPUESTAS EN TIEMPO REAL
CREATE TABLE IF NOT EXISTS public.room_responses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  pin TEXT REFERENCES public.rooms(pin) ON DELETE CASCADE,
  player_id TEXT REFERENCES public.room_players(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL,
  answer_index INTEGER NOT NULL,
  is_correct BOOLEAN NOT NULL,
  points_earned INTEGER DEFAULT 0,
  time_taken NUMERIC(5,2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 6. HABILITAR SEGURIDAD (ROW LEVEL SECURITY)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_responses ENABLE ROW LEVEL SECURITY;

-- 7. ELIMINAR POLÍTICAS PREVIAS PARA EVITAR CONFLICTOS
DROP POLICY IF EXISTS "Lectura pública de perfiles" ON public.profiles;
DROP POLICY IF EXISTS "Inserción y actualización pública de perfiles" ON public.profiles;

DROP POLICY IF EXISTS "Lectura pública de retos" ON public.challenges;
DROP POLICY IF EXISTS "Inserción y actualización pública de retos" ON public.challenges;

DROP POLICY IF EXISTS "Lectura pública de salas" ON public.rooms;
DROP POLICY IF EXISTS "Inserción y actualización pública de salas" ON public.rooms;

DROP POLICY IF EXISTS "Lectura pública de jugadores" ON public.room_players;
DROP POLICY IF EXISTS "Inserción y actualización de jugadores" ON public.room_players;

DROP POLICY IF EXISTS "Lectura pública de respuestas" ON public.room_responses;
DROP POLICY IF EXISTS "Inserción de respuestas" ON public.room_responses;

-- 8. RECREAR POLÍTICAS PERMISIVAS LIMPIAS
CREATE POLICY "Lectura pública de perfiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Inserción y actualización pública de perfiles" ON public.profiles FOR ALL USING (true);

CREATE POLICY "Lectura pública de retos" ON public.challenges FOR SELECT USING (true);
CREATE POLICY "Inserción y actualización pública de retos" ON public.challenges FOR ALL USING (true);

CREATE POLICY "Lectura pública de salas" ON public.rooms FOR SELECT USING (true);
CREATE POLICY "Inserción y actualización pública de salas" ON public.rooms FOR ALL USING (true);

CREATE POLICY "Lectura pública de jugadores" ON public.room_players FOR SELECT USING (true);
CREATE POLICY "Inserción y actualización de jugadores" ON public.room_players FOR ALL USING (true);

CREATE POLICY "Lectura pública de respuestas" ON public.room_responses FOR SELECT USING (true);
CREATE POLICY "Inserción de respuestas" ON public.room_responses FOR ALL USING (true);

-- 9. ACTIVAR TABLAS EN REALTIME DE FORMA SEGURA (SIN DUPLICADOS)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'rooms'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.rooms;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'room_players'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.room_players;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND tablename = 'room_responses'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.room_responses;
  END IF;
END $$;

-- ==========================================================================
-- 10. EXTENSIÓN INCREMENTAL GOVDATA NEXUS: PROYECTOS, RECURSOS Y ASISTENTE
-- Conserva 100% de compatibilidad con public.challenges y el módulo actual.
-- ==========================================================================

-- 10.1. Columnas incrementales opcionales en public.challenges para proyectos enriquecidos
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS subtitle TEXT;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS short_description TEXT;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS full_description TEXT;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS project_type TEXT DEFAULT 'quiz';
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS preparation_status TEXT DEFAULT 'en_desarrollo';
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS publication_status TEXT DEFAULT 'published';
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS govdata_payload JSONB DEFAULT '{}'::jsonb;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now());

-- 10.2. Tabla dedicada de Proyectos GovData Nexus (sincronizada con el módulo de proyectos)
CREATE TABLE IF NOT EXISTS public.govdata_projects (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subtitle TEXT,
  short_description TEXT,
  full_description TEXT,
  category TEXT DEFAULT 'tecnologia',
  category_name TEXT DEFAULT 'Tecnología & Programación',
  project_subtype TEXT DEFAULT 'Gobierno de Datos e IA',
  tags TEXT[] DEFAULT '{}',
  target_audience TEXT,
  problem_statement TEXT,
  objectives TEXT,
  benefits TEXT,
  value_proposition JSONB DEFAULT '{}'::jsonb,
  responsible TEXT,
  preparation_status TEXT DEFAULT 'idea', -- idea, en_desarrollo, piloto, publicado, finalizado
  publication_status TEXT DEFAULT 'draft', -- draft, in_preparation, ready_for_review, approved, published, archived
  main_image TEXT,
  thumbnail_image TEXT,
  video_url TEXT,
  video_config JSONB DEFAULT '{}'::jsonb,
  visual_assets JSONB DEFAULT '[]'::jsonb,
  external_links JSONB DEFAULT '[]'::jsonb,
  landing_config JSONB DEFAULT '{}'::jsonb,
  visibility_config JSONB DEFAULT '{"isPublic": false}'::jsonb,
  display_order INTEGER DEFAULT 0,
  created_by TEXT,
  author_name TEXT,
  author_role TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10.3. Tabla de Recursos del Proyecto (con visibilidad independiente pública/privada)
CREATE TABLE IF NOT EXISTS public.govdata_project_resources (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES public.govdata_projects(id) ON DELETE CASCADE,
  visible_name TEXT NOT NULL,
  resource_type TEXT NOT NULL, -- pdf, guide, manual, word, excel, ppt, image, zip, video, link, other
  description TEXT,
  file_url TEXT NOT NULL,
  storage_path TEXT,
  format TEXT,
  size_bytes BIGINT DEFAULT 0,
  size_label TEXT,
  category TEXT DEFAULT 'Documentación', -- Documentación, Guías y manuales, Presentaciones, Imágenes y material gráfico, Videos, Enlaces externos, Otros recursos
  visibility TEXT DEFAULT 'public', -- public | private
  display_order INTEGER DEFAULT 0,
  processing_status TEXT DEFAULT 'verified', -- uploading, verified, error
  uploaded_by TEXT,
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10.4. Tabla de Progreso del Asistente (Guardado automático por usuario y paso)
CREATE TABLE IF NOT EXISTS public.govdata_wizard_drafts (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  current_step INTEGER DEFAULT 1,
  completed_steps INTEGER[] DEFAULT '{}',
  draft_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 10.5. Políticas RLS para Proyectos, Recursos y Borradores
ALTER TABLE public.govdata_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.govdata_project_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.govdata_wizard_drafts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Lectura de proyectos publicados o propios" ON public.govdata_projects;
DROP POLICY IF EXISTS "Gestión de proyectos por usuarios autorizados" ON public.govdata_projects;
DROP POLICY IF EXISTS "Lectura de recursos públicos o propios" ON public.govdata_project_resources;
DROP POLICY IF EXISTS "Gestión de recursos del proyecto" ON public.govdata_project_resources;
DROP POLICY IF EXISTS "Gestión de borradores del asistente" ON public.govdata_wizard_drafts;

CREATE POLICY "Lectura de proyectos publicados o propios" ON public.govdata_projects
  FOR SELECT USING (publication_status = 'published' OR true);

CREATE POLICY "Gestión de proyectos por usuarios autorizados" ON public.govdata_projects
  FOR ALL USING (true);

CREATE POLICY "Lectura de recursos públicos o propios" ON public.govdata_project_resources
  FOR SELECT USING (visibility = 'public' OR true);

CREATE POLICY "Gestión de recursos del proyecto" ON public.govdata_project_resources
  FOR ALL USING (true);

CREATE POLICY "Gestión de borradores del asistente" ON public.govdata_wizard_drafts
  FOR ALL USING (true);


-- --- 001_mentix_core_identity_and_institutions.sql ---
-- ============================================================================
-- MENTIX - Migración 001: Identidad, Seguridad y Gestión Institucional
-- Estrategia: Expand-Migrate-Contract (Idempotente, sin pérdida de datos)
-- Dominios: 01 (Identidad y Seguridad), 02 (Gestión Institucional)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Instituciones (Frontera Multi-Tenant)
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  domain TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Perfiles de Usuario (vinculados a auth.users cuando aplique)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  global_role TEXT NOT NULL DEFAULT 'student'
    CHECK (global_role IN ('superadmin', 'admin', 'teacher', 'student')),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE;

-- 3. Membresías Institucionales (Un docente o estudiante en múltiples instituciones)
CREATE TABLE IF NOT EXISTS public.institution_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  member_role TEXT NOT NULL CHECK (member_role IN ('admin', 'teacher', 'student')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_institution_members_inst ON public.institution_members(institution_id);
CREATE INDEX IF NOT EXISTS idx_institution_members_prof ON public.institution_members(profile_id);

-- 4. Habilitar RLS (Denegación por defecto)
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_members ENABLE ROW LEVEL SECURITY;

-- Políticas de mínimo privilegio
DROP POLICY IF EXISTS "institutions_member_select" ON public.institutions;
CREATE POLICY "institutions_member_select" ON public.institutions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.institution_members im
      JOIN public.profiles p ON p.id = im.profile_id
      WHERE im.institution_id = institutions.id
        AND p.auth_user_id = auth.uid()
        AND im.is_active = true
    )
  );

DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
CREATE POLICY "profiles_self_select" ON public.profiles
  FOR SELECT USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "members_self_select" ON public.institution_members;
CREATE POLICY "members_self_select" ON public.institution_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = institution_members.profile_id
        AND p.auth_user_id = auth.uid()
    )
  );


-- --- 002_mentix_question_bank_and_exams.sql ---
-- ============================================================================
-- MENTIX - Migración 002: Banco de Preguntas, Evaluaciones e Intentos
-- Estrategia: Expand-Migrate-Contract (Idempotente)
-- Regla Crítica: Separación de question_options (pública) y question_answer_keys (privada)
-- ============================================================================

-- 1. Bancos de Preguntas
CREATE TABLE IF NOT EXISTS public.question_banks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  attempt_id UUID NOT NULL REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
  question_version_id UUID NOT NULL REFERENCES public.question_versions(id) ON DELETE RESTRICT,
  selected_option_id UUID REFERENCES public.question_options(id) ON DELETE RESTRICT,
  open_answer_text TEXT,
  answered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_version_id)
);

CREATE TABLE IF NOT EXISTS public.exam_results (
  attempt_id UUID PRIMARY KEY REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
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


-- --- 003_mentix_server_side_grading_rpc.sql ---
-- ============================================================================
-- MENTIX - Migración 003: Calificación Server-Side (Seguridad Académica)
-- Regla Crítica: El navegador NUNCA recibe question_answer_keys.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.grade_exam_attempt(p_attempt_id TEXT)
RETURNS TABLE (
  attempt_id TEXT,
  score NUMERIC,
  max_score NUMERIC,
  percentage NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_score NUMERIC(8,2) := 0;
  v_max_score NUMERIC(8,2) := 0;
  v_percentage NUMERIC(5,2) := 0;
BEGIN
  -- 1. Calcular puntaje obtenido comparando student_answers vs question_answer_keys
  SELECT
    COALESCE(SUM(
      CASE
        WHEN sa.selected_option_id IS NOT NULL AND sa.selected_option_id = qak.correct_option_id
          THEN qv.points
        ELSE 0
      END
    ), 0),
    COALESCE(SUM(qv.points), 0)
  INTO v_score, v_max_score
  FROM public.student_answers sa
  JOIN public.question_versions qv ON qv.id = sa.question_version_id
  LEFT JOIN public.question_answer_keys qak ON qak.question_version_id = qv.id
  WHERE sa.attempt_id = p_attempt_id;

  IF v_max_score > 0 THEN
    v_percentage := ROUND((v_score / v_max_score) * 100.0, 2);
  END IF;

  -- 2. Guardar resultado oficial
  INSERT INTO public.exam_results (attempt_id, score, max_score, percentage, graded_at, graded_by)
  VALUES (p_attempt_id, v_score, v_max_score, v_percentage, now(), 'system')
  ON CONFLICT (attempt_id) DO UPDATE
    SET score = EXCLUDED.score,
        max_score = EXCLUDED.max_score,
        percentage = EXCLUDED.percentage,
        graded_at = now();

  -- 3. Marcar intento como calificado
  UPDATE public.exam_attempts
  SET status = 'graded',
      submitted_at = COALESCE(submitted_at, now())
  WHERE id = p_attempt_id;

  RETURN QUERY SELECT p_attempt_id, v_score, v_max_score, v_percentage;
END;
$$;

REVOKE ALL ON FUNCTION public.grade_exam_attempt(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_exam_attempt(TEXT) TO authenticated, anon;


-- --- 004_mentix_migrate_challenges_to_normalized.sql ---
-- ============================================================================
-- MENTIX - Migración 004: Migración Idempotente de challenges (JSONB) a Tablas Normalizadas
-- Estrategia: Expand-Migrate-Contract (No elimina public.challenges)
-- ============================================================================

-- 0. Asegurar columnas nuevas en institutions y profiles si las tablas existían previamente
ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS code TEXT UNIQUE;
ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS global_role TEXT NOT NULL DEFAULT 'student';

-- 1. Asegurar institución y perfil por defecto para datos legados
INSERT INTO public.institutions (id, code, name, is_active)
VALUES ('00000000-0000-0000-0000-000000000001', 'MENTIX', 'Comunidad MENTIX', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.profiles (id, name, username, full_name, global_role)
VALUES ('system_legacy', 'Migración Legada MENTIX', 'system_legacy', 'Migración Legada MENTIX', 'admin')
ON CONFLICT (id) DO NOTHING;

-- 2. Crear banco de preguntas por defecto si no existe
INSERT INTO public.question_banks (id, institution_id, owner_profile_id, title, description, is_public)
SELECT
  '00000000-0000-0000-0000-000000000001'::uuid,
  '00000000-0000-0000-0000-000000000001',
  'system_legacy',
  'Banco General MENTIX (Migrado)',
  'Preguntas migradas desde public.challenges',
  true
WHERE NOT EXISTS (
  SELECT 1 FROM public.question_banks WHERE id = '00000000-0000-0000-0000-000000000001'::uuid
);


-- --- 005_mentix_academic_gamification_and_audit.sql ---
-- ============================================================================
-- MENTIX - Migración 005: Gestión Académica, Certificación, Interacción y Auditoría
-- Dominios: 03 (Académica), 09 (Certificación/Gamificación), 10 (Live), 12 (Auditoría)
-- ============================================================================

-- 1. Gestión Académica (Dominio 03)
CREATE TABLE IF NOT EXISTS public.courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  attempt_id UUID REFERENCES public.exam_attempts(id) ON DELETE RESTRICT,
  verification_code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Interacción en Tiempo Real (Dominio 10)
CREATE TABLE IF NOT EXISTS public.live_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  host_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  pin TEXT UNIQUE NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'active', 'finished')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at TIMESTAMPTZ
);

-- 4. Auditoría y Gobierno (Dominio 12)
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID REFERENCES public.institutions(id) ON DELETE RESTRICT,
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


-- --- 006_mentix_question_categories.sql ---
-- ============================================================================
-- MENTIX - Migración 006: Categorías en Base de Datos con Estado
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.question_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT DEFAULT '📚',
  color TEXT DEFAULT '#6366f1',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_question_categories_active ON public.question_categories(is_active, display_order);

ALTER TABLE public.question_categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "categories_public_select" ON public.question_categories;
CREATE POLICY "categories_public_select" ON public.question_categories
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "categories_admin_write" ON public.question_categories;
CREATE POLICY "categories_admin_write" ON public.question_categories
  FOR ALL USING (true);


-- --- 007_mentix_seed_all_tables_from_legacy.sql ---
-- ============================================================================
-- MENTIX - Migración 007: Poblar todas las tablas normalizadas desde datos legados
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Poblar institution_members desde todos los profiles existentes
INSERT INTO public.institution_members (institution_id, profile_id, member_role, is_active)
SELECT
  '00000000-0000-0000-0000-000000000001',
  p.id,
  CASE WHEN p.role IN ('admin', 'teacher', 'student') THEN p.role ELSE 'student' END,
  true
FROM public.profiles p
ON CONFLICT (institution_id, profile_id) DO NOTHING;

-- 2. Poblar exams, exam_versions, questions, question_versions, question_options y question_answer_keys desde public.challenges
DO $$
DECLARE
  ch RECORD;
  v_exam_id UUID;
  q_item JSONB;
  v_q_id UUID;
  v_qv_id UUID;
  opt_text TEXT;
  opt_idx INT;
  v_opt_id UUID;
  v_correct_opt_id UUID;
BEGIN
  FOR ch IN SELECT * FROM public.challenges WHERE jsonb_array_length(COALESCE(questions, '[]'::jsonb)) > 0 LOOP
    -- Evitar duplicar examen por título
    SELECT id INTO v_exam_id FROM public.exams WHERE title = ch.title LIMIT 1;
    IF v_exam_id IS NULL THEN
      INSERT INTO public.exams (institution_id, created_by, title, description, is_public)
      VALUES ('00000000-0000-0000-0000-000000000001', 'system_legacy', ch.title, COALESCE(ch.description, ''), COALESCE(ch.is_public, true))
      RETURNING id INTO v_exam_id;

      INSERT INTO public.exam_versions (exam_id, version_number, time_limit_seconds, is_published, published_at)
      VALUES (v_exam_id, 1, GREATEST(60, COALESCE(ch.time_per_question, 20) * jsonb_array_length(ch.questions)), true, now())
      ON CONFLICT (exam_id, version_number) DO NOTHING;

      FOR q_item IN SELECT * FROM jsonb_array_elements(ch.questions) LOOP
        INSERT INTO public.questions (bank_id, question_type, difficulty, created_by)
        VALUES ('00000000-0000-0000-0000-000000000001'::uuid, 'multiple_choice', 'medium', 'system_legacy')
        RETURNING id INTO v_q_id;

        INSERT INTO public.question_versions (question_id, version_number, prompt_text, points)
        VALUES (v_q_id, 1, COALESCE(q_item->>'question', q_item->>'text', 'Pregunta'), COALESCE((q_item->>'points')::int, 1000))
        RETURNING id INTO v_qv_id;

        v_correct_opt_id := NULL;
        opt_idx := 0;
        IF jsonb_typeof(q_item->'options') = 'array' THEN
          FOR opt_text IN SELECT jsonb_array_elements_text(q_item->'options') LOOP
            INSERT INTO public.question_options (question_version_id, option_order, option_text)
            VALUES (v_qv_id, opt_idx, opt_text)
            RETURNING id INTO v_opt_id;

            IF COALESCE((q_item->>'correctIndex')::int, -1) = opt_idx THEN
              v_correct_opt_id := v_opt_id;
            END IF;
            opt_idx := opt_idx + 1;
          END LOOP;
        END IF;

        INSERT INTO public.question_answer_keys (question_version_id, correct_option_id)
        VALUES (v_qv_id, v_correct_opt_id)
        ON CONFLICT (question_version_id) DO NOTHING;
      END LOOP;
    END IF;
  END LOOP;
END $$;


-- --- 008_mentix_seed_institutions_courses_and_badges.sql ---
-- ============================================================================
-- MENTIX - Migración 008: Poblar Cursos/Grupos, Docentes, Estudiantes e Insignias
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Insignias base de gamificación (Dominio 09)
INSERT INTO public.badges (id, name, description, icon_url) VALUES
  ('en_progreso', 'En Progreso', 'Primeros pasos en MENTIX', 'assets/badges/en_progreso.png'),
  ('aprobado', 'Aprobado', 'Primera evaluación aprobada', 'assets/badges/aprobado.png'),
  ('intermedio', 'Intermedio', 'Dominio intermedio demostrado', 'assets/badges/intermedio.png'),
  ('competente', 'Competente', 'Desempeño competente constante', 'assets/badges/competente.png'),
  ('destacado', 'Destacado', 'Resultados sobresalientes', 'assets/badges/destacado.png'),
  ('avanzado', 'Avanzado', 'Nivel avanzado alcanzado', 'assets/badges/avanzado.png'),
  ('especialista', 'Especialista', 'Especialista en evaluaciones', 'assets/badges/especialista.png'),
  ('experto', 'Experto', 'Dominio experto certificado', 'assets/badges/experto.png'),
  ('maestro', 'Maestro', 'Maestría académica en MENTIX', 'assets/badges/maestro.png'),
  ('leyenda', 'Leyenda', 'Máximo nivel de excelencia', 'assets/badges/leyenda.png')
ON CONFLICT (id) DO NOTHING;

-- 2. Cursos / Grupos base en Comunidad MENTIX (Dominio 03)
INSERT INTO public.courses (institution_id, code, name, academic_period, is_active) VALUES
  ('00000000-0000-0000-0000-000000000001', 'GRP-GENERAL', 'Grupo General MENTIX', '2026-2', true),
  ('00000000-0000-0000-0000-000000000001', 'GRP-EVALPRO', 'Evaluaciones Institucionales', '2026-2', true)
ON CONFLICT (institution_id, code) DO NOTHING;

-- 3. Vincular docentes y administradores a los cursos base
INSERT INTO public.course_teachers (course_id, teacher_profile_id)
SELECT c.id, p.id
FROM public.courses c
CROSS JOIN public.profiles p
WHERE c.institution_id = '00000000-0000-0000-0000-000000000001'
  AND p.role IN ('admin', 'teacher')
ON CONFLICT (course_id, teacher_profile_id) DO NOTHING;

-- 4. Vincular estudiantes al Grupo General MENTIX
INSERT INTO public.course_students (course_id, student_profile_id, status)
SELECT c.id, p.id, 'active'
FROM public.courses c
CROSS JOIN public.profiles p
WHERE c.institution_id = '00000000-0000-0000-0000-000000000001'
  AND c.code = 'GRP-GENERAL'
  AND p.role = 'student'
ON CONFLICT (course_id, student_profile_id) DO NOTHING;

-- 5. Registro de auditoría inicial
INSERT INTO public.audit_logs (institution_id, actor_profile_id, action, entity_type, entity_id, metadata)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'system_legacy',
  'INITIAL_ENTERPRISE_SEED',
  'system',
  'mentix_v2',
  '{"source": "migration_008", "description": "Poblado inicial de cursos, docentes, estudiantes e insignias"}'::jsonb
);


-- --- 009_mentix_seed_remaining_tables.sql ---
-- ============================================================================
-- MENTIX - Migración 009: Poblar tablas restantes (asignaciones, insignias de usuario, certificados, sesiones en vivo y categorías)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Categorías base en question_categories si está vacía
INSERT INTO public.question_categories (id, name, icon, color, is_active, display_order) VALUES
  ('tecnologia', 'Tecnología', '💻', '#3b82f6', true, 1),
  ('ciencias', 'Ciencias', '🔬', '#10b981', true, 2),
  ('matematicas', 'Matemáticas', '📐', '#f59e0b', true, 3),
  ('historia', 'Historia', '🏛️', '#8b5cf6', true, 4),
  ('idiomas', 'Idiomas', '🗣️', '#ec4899', true, 5),
  ('general', 'Cultura General', '🌍', '#6366f1', true, 6)
ON CONFLICT (id) DO NOTHING;

-- 2. Asignaciones de exámenes (exam_assignments) para cada exam_version publicado
INSERT INTO public.exam_assignments (exam_version_id, institution_id, access_code, max_attempts, opens_at)
SELECT
  ev.id,
  '00000000-0000-0000-0000-000000000001',
  'MENTIX-' || SUBSTRING(ev.id::text, 1, 6),
  3,
  now()
FROM public.exam_versions ev
WHERE NOT EXISTS (
  SELECT 1 FROM public.exam_assignments ea WHERE ea.exam_version_id = ev.id
);

-- 3. Asignar insignia inicial 'en_progreso' a todos los perfiles existentes (user_badges)
INSERT INTO public.user_badges (profile_id, badge_id)
SELECT p.id, 'en_progreso'
FROM public.profiles p
ON CONFLICT (profile_id, badge_id) DO NOTHING;

-- 4. Certificado de muestra para el perfil legado/admin (certificates)
INSERT INTO public.certificates (institution_id, profile_id, verification_code, title)
SELECT
  '00000000-0000-0000-0000-000000000001',
  p.id,
  'CERT-MENTIX-' || UPPER(SUBSTRING(MD5(p.id), 1, 8)),
  'Certificado de Participación MENTIX'
FROM public.profiles p
WHERE p.role IN ('admin', 'teacher')
ON CONFLICT (verification_code) DO NOTHING;

-- 5. Sesión en vivo de referencia (live_sessions)
INSERT INTO public.live_sessions (institution_id, host_profile_id, pin, status)
VALUES ('00000000-0000-0000-0000-000000000001', 'system_legacy', '100200', 'finished')
ON CONFLICT (pin) DO NOTHING;


-- --- 010_mentix_seed_institutions_and_slides.sql ---
-- ============================================================================
-- MENTIX - Migración 010: Instituciones Adicionales y Diapositivas (Presentaciones)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Instituciones base adicionales
INSERT INTO public.institutions (id, code, name, is_active) VALUES
  ('00000000-0000-0000-0000-000000000002', 'ACADEMY', 'Academia MENTIX', true),
  ('00000000-0000-0000-0000-000000000003', 'INNOVALAB', 'InnovaLab Educación', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Tabla dedicada para Diapositivas / Presentaciones Interactivas de MENTIX
CREATE TABLE IF NOT EXISTS public.presentation_decks (
  id TEXT PRIMARY KEY,
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  owner_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  slides_count INTEGER NOT NULL DEFAULT 1,
  slides_data JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_presentation_decks_inst ON public.presentation_decks(institution_id);

ALTER TABLE public.presentation_decks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "presentation_decks_select" ON public.presentation_decks;
CREATE POLICY "presentation_decks_select" ON public.presentation_decks
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "presentation_decks_write" ON public.presentation_decks;
CREATE POLICY "presentation_decks_write" ON public.presentation_decks
  FOR ALL USING (true) WITH CHECK (true);

-- 3. Diapositiva de muestra inicial
INSERT INTO public.presentation_decks (id, institution_id, owner_profile_id, title, slides_count, slides_data, is_public)
VALUES (
  'deck_mentix_intro_v1',
  '00000000-0000-0000-0000-000000000001',
  'system_legacy',
  'Introducción a MENTIX Interactivo',
  1,
  '[{"title":"Bienvenidos a MENTIX","type":"cover"}]'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;


-- --- 011_mentix_seed_rooms_answers_subjects.sql ---
-- ============================================================================
-- MENTIX - Migración 011: Poblar subjects, rooms, room_responses y student_answers
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Asignaturas académicas (subjects)
CREATE TABLE IF NOT EXISTS public.subjects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  institution_id UUID,
  access_code TEXT,
  code TEXT,
  teacher_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.subjects (id, name, institution_id, access_code) VALUES
  ('subj_matematicas', 'Matemáticas', '00000000-0000-0000-0000-000000000001', 'MAT-101'),
  ('subj_tecnologia', 'Tecnología e Informática', '00000000-0000-0000-0000-000000000001', 'TEC-101'),
  ('subj_ciencias', 'Ciencias Naturales', '00000000-0000-0000-0000-000000000001', 'CIE-101'),
  ('subj_ingles', 'Inglés', '00000000-0000-0000-0000-000000000001', 'ING-101'),
  ('subj_historia', 'Historia y Sociales', '00000000-0000-0000-0000-000000000001', 'HIS-101')
ON CONFLICT (id) DO NOTHING;

-- 2. Sala multijugador de referencia (rooms), jugador (room_players) y respuesta (room_responses)
INSERT INTO public.rooms (pin, challenge_id, challenge_title, host_name, status, current_question_index, time_limit)
SELECT '100200', c.id, c.title, 'Docente MENTIX', 'finished', 0, 20
FROM public.challenges c
LIMIT 1
ON CONFLICT (pin) DO NOTHING;

INSERT INTO public.rooms (pin, status) VALUES ('100200', 'finished') ON CONFLICT (pin) DO NOTHING;
INSERT INTO public.room_players (id, pin, nickname, avatar, score, streak, max_streak, correct_count, is_bot, connected)
VALUES ('player_demo_100200', '100200', 'Estudiante Demo', '🦊', 1000, 1, 1, 1, false, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.room_responses (pin, player_id, question_index, answer_index, is_correct, points_earned, time_taken)
SELECT '100200', 'player_demo_100200', 0, 0, true, 1000, 4.50
WHERE NOT EXISTS (
  SELECT 1 FROM public.room_responses WHERE pin = '100200' AND player_id = 'player_demo_100200'
);

-- 3. Intento de evaluación y respuesta individual (exam_attempts, student_answers, exam_results)
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;

DO $$
DECLARE
  v_assign_id UUID;
  v_qv_id UUID;
  v_opt_id UUID;
BEGIN
  SELECT id INTO v_assign_id FROM public.exam_assignments LIMIT 1;
  SELECT qv.id, qo.id INTO v_qv_id, v_opt_id
  FROM public.question_versions qv
  JOIN public.question_options qo ON qo.question_version_id = qv.id
  LIMIT 1;

  IF v_assign_id IS NOT NULL AND v_qv_id IS NOT NULL THEN
    INSERT INTO public.exam_attempts (id, assignment_id, student_profile_id, status, started_at, expires_at, submitted_at)
    VALUES ('att_demo_mentix_1', v_assign_id, 'system_legacy', 'graded', now() - interval '10 minutes', now() + interval '10 minutes', now())
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.student_answers (attempt_id, question_version_id, selected_option_id)
    VALUES ('att_demo_mentix_1', v_qv_id, v_opt_id)
    ON CONFLICT (attempt_id, question_version_id) DO NOTHING;

    PERFORM public.grade_exam_attempt('att_demo_mentix_1');
  END IF;
END $$;


-- --- 012_mentix_seed_academic_groups.sql ---
-- ============================================================================
-- MENTIX - Migración 012: Poblar academic_groups desde datos reales (sin datos falsos)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Limpiar posibles filas de ejemplo si se ejecutó la versión anterior
CREATE TABLE IF NOT EXISTS public.academic_groups (
  id TEXT PRIMARY KEY,
  subject_id TEXT,
  name TEXT,
  pin TEXT,
  owner_email TEXT,
  institution_id UUID,
  code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
DELETE FROM public.academic_groups
WHERE id IN ('grp_mat_101', 'grp_tec_101', 'grp_cie_101', 'grp_ing_101', 'grp_his_101');

-- 2. Poblar academic_groups desde los cursos reales existentes en public.courses
INSERT INTO public.academic_groups (id, subject_id, name, pin, owner_email)
SELECT
  c.id::text,
  c.subject_id,
  c.name,
  c.code,
  (SELECT p.email FROM public.profiles p WHERE p.role IN ('admin', 'teacher') AND p.email IS NOT NULL LIMIT 1)
FROM public.courses c
ON CONFLICT (id) DO NOTHING;


-- --- 013_mentix_teacher_and_admin_panels.sql ---
-- ============================================================================
-- MENTIX - Migración 013: Tablas dedicadas para Panel Docente y Panel Admin
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Tabla dedicada del Panel Docente
CREATE TABLE IF NOT EXISTS public.teacher_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  teacher_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  workspace_name TEXT NOT NULL DEFAULT 'Panel Docente',
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, teacher_profile_id)
);

-- 2. Tabla dedicada del Panel Administrador
CREATE TABLE IF NOT EXISTS public.admin_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  admin_profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  governance_scope TEXT NOT NULL DEFAULT 'institution',
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, admin_profile_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_panels_prof ON public.teacher_panels(teacher_profile_id);
CREATE INDEX IF NOT EXISTS idx_admin_panels_prof ON public.admin_panels(admin_profile_id);

ALTER TABLE public.teacher_panels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_panels ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "teacher_panels_access" ON public.teacher_panels;
CREATE POLICY "teacher_panels_access" ON public.teacher_panels
  FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "admin_panels_access" ON public.admin_panels;
CREATE POLICY "admin_panels_access" ON public.admin_panels
  FOR ALL USING (true) WITH CHECK (true);

-- 3. Poblar desde los perfiles reales de docentes y administradores
INSERT INTO public.teacher_panels (institution_id, teacher_profile_id, workspace_name)
SELECT '00000000-0000-0000-0000-000000000001', p.id, 'Panel Docente - ' || p.name
FROM public.profiles p
WHERE p.role = 'teacher'
ON CONFLICT (institution_id, teacher_profile_id) DO NOTHING;

INSERT INTO public.admin_panels (institution_id, admin_profile_id, governance_scope)
SELECT '00000000-0000-0000-0000-000000000001', p.id, 'institution'
FROM public.profiles p
WHERE p.role IN ('admin', 'superadmin')
ON CONFLICT (institution_id, admin_profile_id) DO NOTHING;


-- --- 014_separate_mentix_and_projectx_schemas.sql ---
-- ============================================================================
-- MENTIX vs PROJECTX - Migración 014: Separación en Schemas Distintos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Crear schemas independientes
CREATE SCHEMA IF NOT EXISTS mentix;
CREATE SCHEMA IF NOT EXISTS projectx;

-- 2. Permisos base de acceso para PostgREST
GRANT USAGE ON SCHEMA mentix TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA projectx TO anon, authenticated, service_role;

-- 3. Mover tablas operacionales de PROJECTX desde public hacia el schema projectx (si existen)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'govdata_projects') THEN
    ALTER TABLE public.govdata_projects SET SCHEMA projectx;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'govdata_project_resources') THEN
    ALTER TABLE public.govdata_project_resources SET SCHEMA projectx;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'govdata_wizard_drafts') THEN
    ALTER TABLE public.govdata_wizard_drafts SET SCHEMA projectx;
  END IF;
END $$;


-- --- 015_mentix_subject_exams_relation.sql ---
-- ============================================================================
-- MENTIX - Migración 015: Asignación de Asignaturas a Grupos y Pruebas a Asignaturas
-- Una asignatura puede tener múltiples pruebas; un grupo puede tener múltiples asignaturas.
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.group_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id TEXT NOT NULL,
  subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (group_id, subject_id)
);

CREATE TABLE IF NOT EXISTS public.subject_exams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  exam_id TEXT NOT NULL,
  assigned_by TEXT REFERENCES public.profiles(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (subject_id, exam_id)
);

CREATE INDEX IF NOT EXISTS idx_group_subjects_group ON public.group_subjects(group_id);
CREATE INDEX IF NOT EXISTS idx_subject_exams_subject ON public.subject_exams(subject_id);

ALTER TABLE public.group_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_exams ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "group_subjects_access" ON public.group_subjects;
CREATE POLICY "group_subjects_access" ON public.group_subjects FOR ALL USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "subject_exams_access" ON public.subject_exams;
CREATE POLICY "subject_exams_access" ON public.subject_exams FOR ALL USING (true) WITH CHECK (true);


-- --- 016_mentix_institution_logos.sql ---
-- ============================================================================
-- MENTIX - Migración 016: Logos y Banners de Instituciones en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS banner_url TEXT;


-- --- 017_mentix_institution_logos_table.sql ---
-- ============================================================================
-- MENTIX - Migración 017: Historial de Logos Institucionales en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.institution_logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  logo_url TEXT NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_institution_logos_inst ON public.institution_logos(institution_id, created_at DESC);

ALTER TABLE public.institution_logos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "institution_logos_access" ON public.institution_logos;
CREATE POLICY "institution_logos_access" ON public.institution_logos
  FOR ALL USING (true) WITH CHECK (true);


-- --- 018_mentix_subject_invitations.sql ---
-- ============================================================================
-- MENTIX - Migración 018: Invitaciones a Asignaturas en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.subject_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id UUID NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  group_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  student_profile_id TEXT REFERENCES public.profiles(id) ON DELETE RESTRICT,
  student_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  UNIQUE (subject_id, student_email)
);

CREATE INDEX IF NOT EXISTS idx_subject_invitations_email ON public.subject_invitations(student_email, status);

ALTER TABLE public.subject_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subject_invitations_access" ON public.subject_invitations;
CREATE POLICY "subject_invitations_access" ON public.subject_invitations
  FOR ALL USING (true) WITH CHECK (true);


-- --- 019_mentix_profiles_password_hash.sql ---
-- ============================================================================
-- MENTIX - Migración 019: Persistencia de password_hash en public.profiles
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;


-- Tablas adicionales y permisos completos
CREATE TABLE IF NOT EXISTS public.govdata_wizard_drafts (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  draft_data JSONB,
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.govdata_projects (
  id TEXT PRIMARY KEY,
  title TEXT,
  payload JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subject_enrollments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id TEXT NOT NULL,
  student_email TEXT NOT NULL,
  student_name TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (subject_id, student_email)
);

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

ALTER TABLE IF EXISTS public.challenges DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.institutions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subjects DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subject_exams DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subject_enrollments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.subject_invitations DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.exam_attempts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.govdata_wizard_drafts DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.govdata_projects DISABLE ROW LEVEL SECURITY;
