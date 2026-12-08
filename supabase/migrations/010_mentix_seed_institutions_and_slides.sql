-- ============================================================================
-- MENTIX - Migración 010: Instituciones Adicionales y Diapositivas (Presentaciones)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Instituciones base adicionales
INSERT INTO public.institutions (id, code, name, is_active) VALUES
  ('inst_mentix_academy', 'ACADEMY', 'Academia MENTIX', true),
  ('inst_innovalab', 'INNOVALAB', 'InnovaLab Educación', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Tabla dedicada para Diapositivas / Presentaciones Interactivas de MENTIX
CREATE TABLE IF NOT EXISTS public.presentation_decks (
  id TEXT PRIMARY KEY,
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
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
  'mentix_default',
  'system_legacy',
  'Introducción a MENTIX Interactivo',
  1,
  '[{"title":"Bienvenidos a MENTIX","type":"cover"}]'::jsonb,
  true
)
ON CONFLICT (id) DO NOTHING;
