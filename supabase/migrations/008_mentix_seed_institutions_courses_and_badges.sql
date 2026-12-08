-- ============================================================================
-- MENTIX - Migración 008: Poblar Cursos/Grupos, Docentes, Estudiantes e Insignias
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Insignias base de gamificación (Dominio 09)
INSERT INTO public.badges (id, name, description, icon_url) VALUES
  ('en_progreso', 'En Progreso', 'Primeros pasos en MENTIX', 'assets/badges/en_progreso.png'),
  ('aprobado', 'Aprobado', 'Primera evaluación aprobada', 'assets/badges/aprobado.png'),
  ('intermedio', 'Intermedio', 'Dominio intermedio demostrado', 'assets/badges/intermedio.png'),
  ('competente', 'Competente', 'Desempeño competente constante', 'assets/badges/competente.png'),
  ('destacado', 'Destacado', 'Resultados sobresalientes', 'assets/badges/destacado.png'),
  ('avanzado', 'Avanzado', 'Nivel avanzado alcanzado', 'assets/badges/avanzado.png'),
  ('especialista', 'Especialista', 'Especialista en evaluaciones', 'assets/badges/especialista.png'),
  ('experto', 'Experto', 'Dominio experto certificado', 'assets/badges/experto.png'),
  ('maestro', 'Maestro', 'Maestría académica en MENTIX', 'assets/badges/maestro.png'),
  ('leyenda', 'Leyenda', 'Máximo nivel de excelencia', 'assets/badges/leyenda.png')
ON CONFLICT (id) DO NOTHING;

-- 2. Cursos / Grupos base en Comunidad MENTIX (Dominio 03)
INSERT INTO public.courses (institution_id, code, name, academic_period, is_active) VALUES
  ('mentix_default', 'GRP-GENERAL', 'Grupo General MENTIX', '2026-2', true),
  ('mentix_default', 'GRP-EVALPRO', 'Evaluaciones Institucionales', '2026-2', true)
ON CONFLICT (institution_id, code) DO NOTHING;

-- 3. Vincular docentes y administradores a los cursos base
INSERT INTO public.course_teachers (course_id, teacher_profile_id)
SELECT c.id, p.id
FROM public.courses c
CROSS JOIN public.profiles p
WHERE c.institution_id = 'mentix_default'
  AND p.role IN ('admin', 'teacher')
ON CONFLICT (course_id, teacher_profile_id) DO NOTHING;

-- 4. Vincular estudiantes al Grupo General MENTIX
INSERT INTO public.course_students (course_id, student_profile_id, status)
SELECT c.id, p.id, 'active'
FROM public.courses c
CROSS JOIN public.profiles p
WHERE c.institution_id = 'mentix_default'
  AND c.code = 'GRP-GENERAL'
  AND p.role = 'student'
ON CONFLICT (course_id, student_profile_id) DO NOTHING;

-- 5. Registro de auditoría inicial
INSERT INTO public.audit_logs (institution_id, actor_profile_id, action, entity_type, entity_id, metadata)
VALUES (
  'mentix_default',
  'system_legacy',
  'INITIAL_ENTERPRISE_SEED',
  'system',
  'mentix_v2',
  '{"source": "migration_008", "description": "Poblado inicial de cursos, docentes, estudiantes e insignias"}'::jsonb
);
