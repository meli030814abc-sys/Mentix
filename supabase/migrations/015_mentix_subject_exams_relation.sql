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
