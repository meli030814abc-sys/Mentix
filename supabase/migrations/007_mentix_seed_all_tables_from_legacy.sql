-- ============================================================================
-- MENTIX - Migración 007: Poblar todas las tablas normalizadas desde datos legados
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Poblar institution_members desde todos los profiles existentes
INSERT INTO public.institution_members (institution_id, profile_id, member_role, is_active)
SELECT
  'mentix_default',
  p.id,
  CASE WHEN p.role IN ('admin', 'teacher', 'student') THEN p.role ELSE 'student' END,
  true
FROM public.profiles p
ON CONFLICT (institution_id, profile_id) DO NOTHING;

-- 2. Poblar exams, exam_versions, questions, question_versions, question_options y question_answer_keys desde public.challenges
DO $$
DECLARE
  ch RECORD;
  v_exam_id UUID;
  q_item JSONB;
  v_q_id UUID;
  v_qv_id UUID;
  opt_text TEXT;
  opt_idx INT;
  v_opt_id UUID;
  v_correct_opt_id UUID;
BEGIN
  FOR ch IN SELECT * FROM public.challenges WHERE jsonb_array_length(COALESCE(questions, '[]'::jsonb)) > 0 LOOP
    -- Evitar duplicar examen por título
    SELECT id INTO v_exam_id FROM public.exams WHERE title = ch.title LIMIT 1;
    IF v_exam_id IS NULL THEN
      INSERT INTO public.exams (institution_id, created_by, title, description, is_public)
      VALUES ('mentix_default', 'system_legacy', ch.title, COALESCE(ch.description, ''), COALESCE(ch.is_public, true))
      RETURNING id INTO v_exam_id;

      INSERT INTO public.exam_versions (exam_id, version_number, time_limit_seconds, is_published, published_at)
      VALUES (v_exam_id, 1, GREATEST(60, COALESCE(ch.time_per_question, 20) * jsonb_array_length(ch.questions)), true, now())
      ON CONFLICT (exam_id, version_number) DO NOTHING;

      FOR q_item IN SELECT * FROM jsonb_array_elements(ch.questions) LOOP
        INSERT INTO public.questions (bank_id, question_type, difficulty, created_by)
        VALUES ('00000000-0000-0000-0000-000000000001'::uuid, 'multiple_choice', 'medium', 'system_legacy')
        RETURNING id INTO v_q_id;

        INSERT INTO public.question_versions (question_id, version_number, prompt_text, points)
        VALUES (v_q_id, 1, COALESCE(q_item->>'question', q_item->>'text', 'Pregunta'), COALESCE((q_item->>'points')::int, 1000))
        RETURNING id INTO v_qv_id;

        v_correct_opt_id := NULL;
        opt_idx := 0;
        IF jsonb_typeof(q_item->'options') = 'array' THEN
          FOR opt_text IN SELECT jsonb_array_elements_text(q_item->'options') LOOP
            INSERT INTO public.question_options (question_version_id, option_order, option_text)
            VALUES (v_qv_id, opt_idx, opt_text)
            RETURNING id INTO v_opt_id;

            IF COALESCE((q_item->>'correctIndex')::int, -1) = opt_idx THEN
              v_correct_opt_id := v_opt_id;
            END IF;
            opt_idx := opt_idx + 1;
          END LOOP;
        END IF;

        INSERT INTO public.question_answer_keys (question_version_id, correct_option_id)
        VALUES (v_qv_id, v_correct_opt_id)
        ON CONFLICT (question_version_id) DO NOTHING;
      END LOOP;
    END IF;
  END LOOP;
END $$;
