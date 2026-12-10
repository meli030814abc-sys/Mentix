-- ============================================================================
-- MENTIX - Migración 017: Historial de Logos Institucionales en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.institution_logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  logo_url TEXT NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_institution_logos_inst ON public.institution_logos(institution_id, created_at DESC);

ALTER TABLE public.institution_logos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "institution_logos_access" ON public.institution_logos;
CREATE POLICY "institution_logos_access" ON public.institution_logos
  FOR ALL USING (true) WITH CHECK (true);
