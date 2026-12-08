-- ============================================================================
-- MENTIX - Migración 001: Identidad, Seguridad y Gestión Institucional
-- Estrategia: Expand-Migrate-Contract (Idempotente, sin pérdida de datos)
-- Dominios: 01 (Identidad y Seguridad), 02 (Gestión Institucional)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Instituciones (Frontera Multi-Tenant)
CREATE TABLE IF NOT EXISTS public.institutions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  domain TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Perfiles de Usuario (vinculados a auth.users cuando aplique)
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  auth_user_id UUID UNIQUE,
  username TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  email TEXT,
  avatar_url TEXT,
  global_role TEXT NOT NULL DEFAULT 'student'
    CHECK (global_role IN ('superadmin', 'admin', 'teacher', 'student')),
  xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0),
  level INTEGER NOT NULL DEFAULT 1 CHECK (level >= 1),
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE;

-- 3. Membresías Institucionales (Un docente o estudiante en múltiples instituciones)
CREATE TABLE IF NOT EXISTS public.institution_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id TEXT NOT NULL REFERENCES public.institutions(id) ON DELETE RESTRICT,
  profile_id TEXT NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  member_role TEXT NOT NULL CHECK (member_role IN ('admin', 'teacher', 'student')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (institution_id, profile_id)
);

CREATE INDEX IF NOT EXISTS idx_institution_members_inst ON public.institution_members(institution_id);
CREATE INDEX IF NOT EXISTS idx_institution_members_prof ON public.institution_members(profile_id);

-- 4. Habilitar RLS (Denegación por defecto)
ALTER TABLE public.institutions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.institution_members ENABLE ROW LEVEL SECURITY;

-- Políticas de mínimo privilegio
DROP POLICY IF EXISTS "institutions_member_select" ON public.institutions;
CREATE POLICY "institutions_member_select" ON public.institutions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.institution_members im
      JOIN public.profiles p ON p.id = im.profile_id
      WHERE im.institution_id = institutions.id
        AND p.auth_user_id = auth.uid()
        AND im.is_active = true
    )
  );

DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
CREATE POLICY "profiles_self_select" ON public.profiles
  FOR SELECT USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS "members_self_select" ON public.institution_members;
CREATE POLICY "members_self_select" ON public.institution_members
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = institution_members.profile_id
        AND p.auth_user_id = auth.uid()
    )
  );
