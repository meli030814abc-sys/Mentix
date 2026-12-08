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
