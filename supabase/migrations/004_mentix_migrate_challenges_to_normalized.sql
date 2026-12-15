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


-- Sincronizar también govdata_projects desde challenges
INSERT INTO public.govdata_projects (id, title, payload, created_at, updated_at)
SELECT id, title, govdata_payload, created_at, updated_at
FROM public.challenges
WHERE project_type = 'presentation' OR govdata_payload IS NOT NULL
ON CONFLICT (id) DO NOTHING;
