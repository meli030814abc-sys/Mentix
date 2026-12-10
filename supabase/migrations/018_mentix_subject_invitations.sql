-- ============================================================================
-- MENTIX - Migración 018: Invitaciones a Asignaturas en Base de Datos
-- Ejecutar en Supabase SQL Editor (idempotente)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.subject_invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  group_id TEXT NOT NULL,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  student_profile_id TEXT REFERENCES public.profiles(id) ON DELETE RESTRICT,
  student_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  responded_at TIMESTAMPTZ,
  UNIQUE (subject_id, student_email)
);

CREATE INDEX IF NOT EXISTS idx_subject_invitations_email ON public.subject_invitations(student_email, status);

ALTER TABLE public.subject_invitations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subject_invitations_access" ON public.subject_invitations;
CREATE POLICY "subject_invitations_access" ON public.subject_invitations
  FOR ALL USING (true) WITH CHECK (true);
