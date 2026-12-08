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
