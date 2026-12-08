-- ============================================================================
-- MENTIX - Migración 011: Poblar subjects, rooms, room_responses y student_answers
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

-- 1. Asignaturas académicas (subjects)
INSERT INTO public.subjects (id, name, institution_id, access_code) VALUES
  ('subj_matematicas', 'Matemáticas', 'mentix_default', 'MAT-101'),
  ('subj_tecnologia', 'Tecnología e Informática', 'mentix_default', 'TEC-101'),
  ('subj_ciencias', 'Ciencias Naturales', 'mentix_default', 'CIE-101'),
  ('subj_ingles', 'Inglés', 'mentix_default', 'ING-101'),
  ('subj_historia', 'Historia y Sociales', 'mentix_default', 'HIS-101')
ON CONFLICT (id) DO NOTHING;

-- 2. Sala multijugador de referencia (rooms), jugador (room_players) y respuesta (room_responses)
INSERT INTO public.rooms (pin, challenge_id, challenge_title, host_name, status, current_question_index, time_limit)
SELECT '100200', c.id, c.title, 'Docente MENTIX', 'finished', 0, 20
FROM public.challenges c
LIMIT 1
ON CONFLICT (pin) DO NOTHING;

INSERT INTO public.room_players (id, pin, nickname, avatar, score, streak, max_streak, correct_count, is_bot, connected)
VALUES ('player_demo_100200', '100200', 'Estudiante Demo', '🦊', 1000, 1, 1, 1, false, false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.room_responses (pin, player_id, question_index, answer_index, is_correct, points_earned, time_taken)
SELECT '100200', 'player_demo_100200', 0, 0, true, 1000, 4.50
WHERE NOT EXISTS (
  SELECT 1 FROM public.room_responses WHERE pin = '100200' AND player_id = 'player_demo_100200'
);

-- 3. Intento de evaluación y respuesta individual (exam_attempts, student_answers, exam_results)
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;
ALTER TABLE public.exam_attempts ADD COLUMN IF NOT EXISTS submitted_at TIMESTAMPTZ;

DO $$
DECLARE
  v_assign_id UUID;
  v_qv_id UUID;
  v_opt_id UUID;
BEGIN
  SELECT id INTO v_assign_id FROM public.exam_assignments LIMIT 1;
  SELECT qv.id, qo.id INTO v_qv_id, v_opt_id
  FROM public.question_versions qv
  JOIN public.question_options qo ON qo.question_version_id = qv.id
  LIMIT 1;

  IF v_assign_id IS NOT NULL AND v_qv_id IS NOT NULL THEN
    INSERT INTO public.exam_attempts (id, assignment_id, student_profile_id, status, started_at, expires_at, submitted_at)
    VALUES ('att_demo_mentix_1', v_assign_id, 'system_legacy', 'graded', now() - interval '10 minutes', now() + interval '10 minutes', now())
    ON CONFLICT (id) DO NOTHING;

    INSERT INTO public.student_answers (attempt_id, question_version_id, selected_option_id)
    VALUES ('att_demo_mentix_1', v_qv_id, v_opt_id)
    ON CONFLICT (attempt_id, question_version_id) DO NOTHING;

    PERFORM public.grade_exam_attempt('att_demo_mentix_1');
  END IF;
END $$;
