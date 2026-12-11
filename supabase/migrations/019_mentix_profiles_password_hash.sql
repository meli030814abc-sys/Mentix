-- ============================================================================
-- MENTIX - Migración 019: Persistencia de password_hash en public.profiles
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS password_hash TEXT;
