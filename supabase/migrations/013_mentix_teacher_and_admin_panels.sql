-- ============================================================================
-- MENTIX - Migración 013: Tablas dedicadas para Panel Docente y Panel Admin
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Tabla dedicada del Panel Docente
CREATE TABLE IF NOT EXISTS public.teacher_panels (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
SELECT 'mentix_default', p.id, 'Panel Docente - ' || p.name
FROM public.profiles p
WHERE p.role = 'teacher'
ON CONFLICT (institution_id, teacher_profile_id) DO NOTHING;

INSERT INTO public.admin_panels (institution_id, admin_profile_id, governance_scope)
SELECT 'mentix_default', p.id, 'institution'
FROM public.profiles p
WHERE p.role IN ('admin', 'superadmin')
ON CONFLICT (institution_id, admin_profile_id) DO NOTHING;
