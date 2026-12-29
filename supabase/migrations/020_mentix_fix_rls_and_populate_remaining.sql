-- 020_mentix_fix_rls_and_populate_remaining.sql
-- Habilita acceso de la app web (anon/authenticated) a tablas académicas y pobla
-- course_teachers y certificates a partir de datos reales existentes.

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'admin_panels',
    'certificates',
    'course_teachers',
    'course_students',
    'courses',
    'exam_assignments',
    'exam_attempts',
    'exam_results',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('ALTER TABLE IF EXISTS public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "mentix_allow_all_%I" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "mentix_allow_all_%I" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);',
      tbl, tbl
    );
  END LOOP;
END $$;

-- 1. Poblar course_teachers vinculando los cursos existentes con docentes y administradores reales
INSERT INTO public.course_teachers (course_id, teacher_profile_id)
SELECT c.id, p.id
FROM public.courses c
CROSS JOIN public.profiles p
WHERE p.role IN ('teacher', 'admin')
ON CONFLICT (course_id, teacher_profile_id) DO NOTHING;

-- 2. Poblar certificates para intentos calificados con aprobación (>= 60%)
INSERT INTO public.certificates (institution_id, profile_id, attempt_id, verification_code, title)
SELECT
  ea.institution_id,
  att.student_profile_id,
  att.id,
  'MENTIX-' || UPPER(SUBSTRING(MD5(att.id::text || att.student_profile_id::text), 1, 8)),
  'Certificado de Aprobación Académica Mentix'
FROM public.exam_attempts att
JOIN public.exam_assignments ea ON ea.id = att.assignment_id
JOIN public.exam_results res ON res.attempt_id::text = att.id::text
WHERE res.percentage >= 60
ON CONFLICT (verification_code) DO NOTHING;
