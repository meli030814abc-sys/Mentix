-- ============================================================================
-- MENTIX - Migración 003: Calificación Server-Side (Seguridad Académica)
-- Regla Crítica: El navegador NUNCA recibe question_answer_keys.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.grade_exam_attempt(p_attempt_id TEXT)
RETURNS TABLE (
  attempt_id TEXT,
  score NUMERIC,
  max_score NUMERIC,
  percentage NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
#variable_conflict use_column
DECLARE
  v_score NUMERIC(8,2) := 0;
  v_max_score NUMERIC(8,2) := 0;
  v_percentage NUMERIC(5,2) := 0;
BEGIN
  -- 1. Calcular puntaje obtenido comparando student_answers vs question_answer_keys
  SELECT
    COALESCE(SUM(
      CASE
        WHEN sa.selected_option_id IS NOT NULL AND sa.selected_option_id = qak.correct_option_id
          THEN qv.points
        ELSE 0
      END
    ), 0),
    COALESCE(SUM(qv.points), 0)
  INTO v_score, v_max_score
  FROM public.student_answers sa
  JOIN public.question_versions qv ON qv.id = sa.question_version_id
  LEFT JOIN public.question_answer_keys qak ON qak.question_version_id = qv.id
  WHERE sa.attempt_id = p_attempt_id;

  IF v_max_score > 0 THEN
    v_percentage := ROUND((v_score / v_max_score) * 100.0, 2);
  END IF;

  -- 2. Guardar resultado oficial
  INSERT INTO public.exam_results (attempt_id, score, max_score, percentage, graded_at, graded_by)
  VALUES (p_attempt_id, v_score, v_max_score, v_percentage, now(), 'system')
  ON CONFLICT (attempt_id) DO UPDATE
    SET score = EXCLUDED.score,
        max_score = EXCLUDED.max_score,
        percentage = EXCLUDED.percentage,
        graded_at = now();

  -- 3. Marcar intento como calificado
  UPDATE public.exam_attempts
  SET status = 'graded',
      submitted_at = COALESCE(submitted_at, now())
  WHERE id = p_attempt_id;

  RETURN QUERY SELECT p_attempt_id, v_score, v_max_score, v_percentage;
END;
$$;

REVOKE ALL ON FUNCTION public.grade_exam_attempt(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.grade_exam_attempt(TEXT) TO authenticated, anon;
