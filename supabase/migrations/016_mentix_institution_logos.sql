-- ============================================================================
-- MENTIX - Migración 016: Logos y Banners de Instituciones en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS logo_url TEXT;
ALTER TABLE public.institutions ADD COLUMN IF NOT EXISTS banner_url TEXT;
