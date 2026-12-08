-- ============================================================================
-- MENTIX - Migración 009: Poblar tablas restantes (asignaciones, insignias de usuario, certificados, sesiones en vivo y categorías)
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Categorías base en question_categories si está vacía
INSERT INTO public.question_categories (id, name, icon, color, is_active, display_order) VALUES
  ('tecnologia', 'Tecnología', '💻', '#3b82f6', true, 1),
  ('ciencias', 'Ciencias', '🔬', '#10b981', true, 2),
  ('matematicas', 'Matemáticas', '📐', '#f59e0b', true, 3),
  ('historia', 'Historia', '🏛️', '#8b5cf6', true, 4),
  ('idiomas', 'Idiomas', '🗣️', '#ec4899', true, 5),
  ('general', 'Cultura General', '🌍', '#6366f1', true, 6)
ON CONFLICT (id) DO NOTHING;

-- 2. Asignaciones de exámenes (exam_assignments) para cada exam_version publicado
INSERT INTO public.exam_assignments (exam_version_id, institution_id, access_code, max_attempts, opens_at)
SELECT
  ev.id,
  'mentix_default',
  'MENTIX-' || SUBSTRING(ev.id::text, 1, 6),
  3,
  now()
FROM public.exam_versions ev
WHERE NOT EXISTS (
  SELECT 1 FROM public.exam_assignments ea WHERE ea.exam_version_id = ev.id
);

-- 3. Asignar insignia inicial 'en_progreso' a todos los perfiles existentes (user_badges)
INSERT INTO public.user_badges (profile_id, badge_id)
SELECT p.id, 'en_progreso'
FROM public.profiles p
ON CONFLICT (profile_id, badge_id) DO NOTHING;

-- 4. Certificado de muestra para el perfil legado/admin (certificates)
INSERT INTO public.certificates (institution_id, profile_id, verification_code, title)
SELECT
  'mentix_default',
  p.id,
  'CERT-MENTIX-' || UPPER(SUBSTRING(MD5(p.id), 1, 8)),
  'Certificado de Participación MENTIX'
FROM public.profiles p
WHERE p.role IN ('admin', 'teacher')
ON CONFLICT (verification_code) DO NOTHING;

-- 5. Sesión en vivo de referencia (live_sessions)
INSERT INTO public.live_sessions (institution_id, host_profile_id, pin, status)
VALUES ('mentix_default', 'system_legacy', '100200', 'finished')
ON CONFLICT (pin) DO NOTHING;
