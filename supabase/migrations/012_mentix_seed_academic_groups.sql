-- ============================================================================
-- MENTIX - Migración 012: Poblar academic_groups desde datos reales (sin datos falsos)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Limpiar posibles filas de ejemplo si se ejecutó la versión anterior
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
