-- =============================================================================
-- ImanVerse 3D - Supabase PostgreSQL Schema & Secure RPC Backend
-- =============================================================================
-- Cara pakai:
-- 1. Buka Supabase Dashboard -> SQL Editor -> New Query
-- 2. Tempel seluruh isi file ini, lalu klik Run.
-- 3. (Opsional) Buat akun Admin pertama dengan menjalankan:
--      SELECT public.iv_admin_setup('admin', 'Administrator', 'GANTI_PASSWORD_KUAT');
--    Atau langsung buat dari tampilan aplikasi jika belum ada admin.
--
-- Keamanan:
-- - Seluruh tabel mengaktifkan Row Level Security (RLS) TANPA policy publik.
-- - Password di-hash di server PostgreSQL memakai pgcrypto (bcrypt).
-- - Token sesi acak kriptografis (7 hari) disimpan di tabel app_sessions.
-- - Semua hak akses (admin / guru / siswa & kepemilikan kelas) divalidasi di RPC.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- -----------------------------------------------------------------------------
-- 1. TABLES
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_accounts (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.teacher_accounts (
  id serial PRIMARY KEY,
  username text NOT NULL UNIQUE,
  display_name text NOT NULL,
  school_name text NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.classrooms (
  id serial PRIMARY KEY,
  code text NOT NULL UNIQUE,
  owner_teacher_id integer REFERENCES public.teacher_accounts(id) ON DELETE CASCADE,
  title text NOT NULL,
  teacher_name text NOT NULL,
  fase text NOT NULL DEFAULT 'sd-b',
  custom_package jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_accounts (
  id serial PRIMARY KEY,
  classroom_id integer NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  username text NOT NULL,
  display_name text NOT NULL,
  password_hash text NOT NULL,
  active_fase text NOT NULL DEFAULT 'sd-b',
  progress_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS student_accounts_classroom_username_idx
  ON public.student_accounts (classroom_id, username);

CREATE INDEX IF NOT EXISTS student_accounts_username_lower_idx
  ON public.student_accounts (lower(username));

CREATE TABLE IF NOT EXISTS public.classroom_members (
  id serial PRIMARY KEY,
  classroom_id integer NOT NULL REFERENCES public.classrooms(id) ON DELETE CASCADE,
  student_account_id integer REFERENCES public.student_accounts(id) ON DELETE CASCADE,
  student_id text NOT NULL,
  name text NOT NULL,
  avatar jsonb NOT NULL,
  level integer NOT NULL DEFAULT 1,
  xp integer NOT NULL DEFAULT 0,
  coins integer NOT NULL DEFAULT 60,
  buildings_done integer NOT NULL DEFAULT 0,
  avg_score integer NOT NULL DEFAULT 0,
  best_arena integer NOT NULL DEFAULT 0,
  books_count integer NOT NULL DEFAULT 0,
  kavling_count integer NOT NULL DEFAULT 0,
  weak_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_active timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS classroom_members_classroom_student_acc_idx
  ON public.classroom_members (classroom_id, student_account_id);

CREATE UNIQUE INDEX IF NOT EXISTS classroom_members_classroom_student_id_idx
  ON public.classroom_members (classroom_id, student_id);

CREATE TABLE IF NOT EXISTS public.app_sessions (
  token text PRIMARY KEY,
  role text NOT NULL CHECK (role IN ('admin', 'guru', 'siswa')),
  account_id integer NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS app_sessions_expires_at_idx
  ON public.app_sessions (expires_at);

CREATE INDEX IF NOT EXISTS app_sessions_role_account_idx
  ON public.app_sessions (role, account_id);

-- Lock down ALL tables completely (access strictly via SECURITY DEFINER RPCs)
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teacher_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classrooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classroom_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.admin_accounts FROM anon, authenticated;
REVOKE ALL ON public.teacher_accounts FROM anon, authenticated;
REVOKE ALL ON public.classrooms FROM anon, authenticated;
REVOKE ALL ON public.student_accounts FROM anon, authenticated;
REVOKE ALL ON public.classroom_members FROM anon, authenticated;
REVOKE ALL ON public.app_sessions FROM anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. INTERNAL HELPERS (NOT callable directly by anon/authenticated)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public._iv_normalize_username(p_raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT left(
    regexp_replace(
      regexp_replace(lower(trim(coalesce(p_raw, ''))), '[^a-z0-9._-]+', '.', 'g'),
      '^[._-]+|[._-]+$', '', 'g'
    ),
    32
  );
$$;

CREATE OR REPLACE FUNCTION public._iv_normalize_code(p_raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT left(regexp_replace(upper(trim(coalesce(p_raw, ''))), '[^A-Z0-9-]', '', 'g'), 12);
$$;

CREATE OR REPLACE FUNCTION public._iv_valid_fase(p_raw text)
RETURNS text
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT CASE
    WHEN lower(trim(coalesce(p_raw, ''))) IN ('paud','sd-a','sd-b','sd-c','smp','sma','umum')
      THEN lower(trim(p_raw))
    ELSE 'sd-b'
  END;
$$;

CREATE OR REPLACE FUNCTION public._iv_generate_class_code()
RETURNS text
LANGUAGE plpgsql
SET search_path = public, extensions
AS $$
DECLARE
  v_code text;
  v_i integer;
BEGIN
  FOR v_i IN 1..20 LOOP
    v_code := 'PAI-' || lpad(((floor(random() * 900) + 100)::integer)::text, 3, '0');
    IF NOT EXISTS (SELECT 1 FROM public.classrooms WHERE code = v_code) THEN
      RETURN v_code;
    END IF;
  END LOOP;
  RETURN 'KLS-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));
END;
$$;

CREATE OR REPLACE FUNCTION public._iv_create_session(p_role text, p_account_id integer)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_token text;
BEGIN
  DELETE FROM public.app_sessions WHERE expires_at < now();
  v_token := p_role || '_' || encode(extensions.gen_random_bytes(32), 'hex');
  INSERT INTO public.app_sessions (token, role, account_id, expires_at)
  VALUES (v_token, p_role, p_account_id, now() + interval '7 days');
  RETURN v_token;
END;
$$;

CREATE OR REPLACE FUNCTION public._iv_resolve_session(p_token text)
RETURNS TABLE(role text, account_id integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_token IS NULL OR length(trim(p_token)) < 16 THEN
    RETURN;
  END IF;
  RETURN QUERY
    SELECT s.role, s.account_id
    FROM public.app_sessions s
    WHERE s.token = trim(p_token)
      AND s.expires_at > now()
    LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public._iv_build_classroom_json(p_classroom_id integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_cls public.classrooms%ROWTYPE;
  v_students jsonb := '{}'::jsonb;
BEGIN
  SELECT * INTO v_cls FROM public.classrooms WHERE id = p_classroom_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT coalesce(
    jsonb_object_agg(
      m.student_id,
      jsonb_build_object(
        'studentId', m.student_id,
        'name', m.name,
        'avatar', m.avatar,
        'level', m.level,
        'xp', m.xp,
        'coins', m.coins,
        'buildingsDone', m.buildings_done,
        'avgScore', m.avg_score,
        'bestArena', m.best_arena,
        'booksCount', m.books_count,
        'kavlingCount', m.kavling_count,
        'weakTopics', m.weak_topics,
        'lastActive', floor(extract(epoch from m.last_active) * 1000)::bigint,
        'online', (m.last_active > now() - interval '2 minutes')
      )
    ),
    '{}'::jsonb
  )
  INTO v_students
  FROM public.classroom_members m
  WHERE m.classroom_id = v_cls.id;

  RETURN jsonb_build_object(
    'code', v_cls.code,
    'title', v_cls.title,
    'teacherName', v_cls.teacher_name,
    'fase', v_cls.fase,
    'customPackage', v_cls.custom_package,
    'updatedAt', floor(extract(epoch from v_cls.updated_at) * 1000)::bigint,
    'students', v_students
  );
END;
$$;

CREATE OR REPLACE FUNCTION public._iv_list_teachers_json()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id,
        'username', t.username,
        'displayName', t.display_name,
        'schoolName', t.school_name,
        'isActive', t.is_active,
        'classCount', (SELECT count(*)::integer FROM public.classrooms c WHERE c.owner_teacher_id = t.id),
        'createdAt', floor(extract(epoch from t.created_at) * 1000)::bigint,
        'updatedAt', floor(extract(epoch from t.updated_at) * 1000)::bigint
      )
      ORDER BY t.display_name ASC, t.id ASC
    ),
    '[]'::jsonb
  )
  FROM public.teacher_accounts t;
$$;

CREATE OR REPLACE FUNCTION public._iv_list_teacher_classrooms_json(p_teacher_id integer)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT coalesce(
    jsonb_agg(public._iv_build_classroom_json(c.id) ORDER BY c.id ASC),
    '[]'::jsonb
  )
  FROM public.classrooms c
  WHERE c.owner_teacher_id = p_teacher_id;
$$;

CREATE OR REPLACE FUNCTION public._iv_list_student_accounts_json(p_classroom_id integer)
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', sa.id,
        'username', sa.username,
        'displayName', sa.display_name,
        'hasProgress', (sa.progress_data IS NOT NULL),
        'createdAt', floor(extract(epoch from sa.created_at) * 1000)::bigint,
        'updatedAt', floor(extract(epoch from sa.updated_at) * 1000)::bigint
      )
      ORDER BY sa.display_name ASC, sa.id ASC
    ),
    '[]'::jsonb
  )
  FROM public.student_accounts sa
  WHERE sa.classroom_id = p_classroom_id;
$$;

-- Revoke internal helpers from public roles
REVOKE ALL ON FUNCTION public._iv_normalize_username(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_normalize_code(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_valid_fase(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_generate_class_code() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_create_session(text, integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_resolve_session(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_build_classroom_json(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_list_teachers_json() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_list_teacher_classrooms_json(integer) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public._iv_list_student_accounts_json(integer) FROM PUBLIC, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. AUTH & SESSION RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.iv_admin_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*)::integer INTO v_count FROM public.admin_accounts;
  RETURN jsonb_build_object('ok', true, 'needsSetup', (v_count = 0));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_admin_setup(
  p_username text,
  p_display_name text,
  p_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_count integer;
  v_username text := public._iv_normalize_username(p_username);
  v_name text := left(trim(coalesce(p_display_name, '')), 60);
  v_admin public.admin_accounts%ROWTYPE;
  v_token text;
BEGIN
  SELECT count(*)::integer INTO v_count FROM public.admin_accounts;
  IF v_count > 0 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akun admin sudah ada. Silakan masuk.');
  END IF;
  IF length(v_username) < 2 OR length(coalesce(p_password, '')) < 6 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Username minimal 2 karakter dan password minimal 6 karakter.');
  END IF;
  IF v_name = '' THEN
    v_name := 'Administrator';
  END IF;

  INSERT INTO public.admin_accounts (username, display_name, password_hash)
  VALUES (v_username, v_name, extensions.crypt(p_password, extensions.gen_salt('bf')))
  RETURNING * INTO v_admin;

  v_token := public._iv_create_session('admin', v_admin.id);
  RETURN jsonb_build_object(
    'ok', true,
    'token', v_token,
    'admin', jsonb_build_object('id', v_admin.id, 'username', v_admin.username, 'displayName', v_admin.display_name)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_unified_login(
  p_username text,
  p_password text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_raw_lower text := lower(trim(coalesce(p_username, '')));
  v_uname text := public._iv_normalize_username(p_username);
  v_pw text := coalesce(p_password, '');
  v_admin public.admin_accounts%ROWTYPE;
  v_teacher public.teacher_accounts%ROWTYPE;
  v_student record;
  v_token text;
  v_cls_json jsonb;
BEGIN
  IF v_raw_lower = '' OR v_pw = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Masukkan username dan password.');
  END IF;

  -- 1. Check Admin
  SELECT * INTO v_admin
  FROM public.admin_accounts
  WHERE lower(username) = v_raw_lower OR lower(username) = v_uname
  LIMIT 1;
  IF FOUND AND extensions.crypt(v_pw, v_admin.password_hash) = v_admin.password_hash THEN
    v_token := public._iv_create_session('admin', v_admin.id);
    RETURN jsonb_build_object(
      'ok', true,
      'authenticated', true,
      'role', 'admin',
      'token', v_token,
      'admin', jsonb_build_object('id', v_admin.id, 'username', v_admin.username, 'displayName', v_admin.display_name)
    );
  END IF;

  -- 2. Check Teacher
  SELECT * INTO v_teacher
  FROM public.teacher_accounts
  WHERE (lower(username) = v_raw_lower OR lower(username) = v_uname)
  LIMIT 1;
  IF FOUND AND extensions.crypt(v_pw, v_teacher.password_hash) = v_teacher.password_hash THEN
    IF NOT v_teacher.is_active THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Akun guru sedang dinonaktifkan oleh admin.');
    END IF;
    v_token := public._iv_create_session('guru', v_teacher.id);
    RETURN jsonb_build_object(
      'ok', true,
      'authenticated', true,
      'role', 'guru',
      'token', v_token,
      'teacher', jsonb_build_object(
        'id', v_teacher.id,
        'username', v_teacher.username,
        'displayName', v_teacher.display_name,
        'schoolName', v_teacher.school_name
      ),
      'classrooms', public._iv_list_teacher_classrooms_json(v_teacher.id)
    );
  END IF;

  -- 3. Check Student (supports multiple students sharing display name by checking password)
  FOR v_student IN
    SELECT sa.*, c.code AS classroom_code, c.custom_package AS cls_custom_package, c.fase AS cls_fase
    FROM public.student_accounts sa
    JOIN public.classrooms c ON c.id = sa.classroom_id
    WHERE lower(sa.username) = v_raw_lower
       OR lower(sa.username) = v_uname
       OR lower(trim(sa.display_name)) = v_raw_lower
    ORDER BY (lower(sa.username) = v_raw_lower) DESC, sa.id ASC
  LOOP
    IF extensions.crypt(v_pw, v_student.password_hash) = v_student.password_hash THEN
      v_token := public._iv_create_session('siswa', v_student.id);
      v_cls_json := public._iv_build_classroom_json(v_student.classroom_id);
      RETURN jsonb_build_object(
        'ok', true,
        'authenticated', true,
        'role', 'siswa',
        'token', v_token,
        'student', jsonb_build_object(
          'id', v_student.id,
          'username', v_student.username,
          'displayName', v_student.display_name,
          'classroomCode', v_student.classroom_code
        ),
        'classroom', v_cls_json,
        'activeFase', coalesce(v_student.cls_fase, v_student.active_fase),
        'progress', v_student.progress_data,
        'customPackage', v_student.cls_custom_package
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object('ok', false, 'error', 'Username atau password salah.');
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_get_session(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_admin public.admin_accounts%ROWTYPE;
  v_teacher public.teacher_accounts%ROWTYPE;
  v_student record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', true, 'authenticated', false);
  END IF;

  IF v_sess.role = 'admin' THEN
    SELECT * INTO v_admin FROM public.admin_accounts WHERE id = v_sess.account_id LIMIT 1;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', true, 'authenticated', false);
    END IF;
    RETURN jsonb_build_object(
      'ok', true,
      'authenticated', true,
      'role', 'admin',
      'token', trim(p_token),
      'admin', jsonb_build_object('id', v_admin.id, 'username', v_admin.username, 'displayName', v_admin.display_name)
    );
  ELSIF v_sess.role = 'guru' THEN
    SELECT * INTO v_teacher FROM public.teacher_accounts WHERE id = v_sess.account_id AND is_active = true LIMIT 1;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', true, 'authenticated', false);
    END IF;
    RETURN jsonb_build_object(
      'ok', true,
      'authenticated', true,
      'role', 'guru',
      'token', trim(p_token),
      'teacher', jsonb_build_object(
        'id', v_teacher.id,
        'username', v_teacher.username,
        'displayName', v_teacher.display_name,
        'schoolName', v_teacher.school_name
      ),
      'classrooms', public._iv_list_teacher_classrooms_json(v_teacher.id)
    );
  ELSIF v_sess.role = 'siswa' THEN
    SELECT sa.*, c.code AS classroom_code, c.custom_package AS cls_custom_package, c.fase AS cls_fase
    INTO v_student
    FROM public.student_accounts sa
    JOIN public.classrooms c ON c.id = sa.classroom_id
    WHERE sa.id = v_sess.account_id
    LIMIT 1;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', true, 'authenticated', false);
    END IF;
    RETURN jsonb_build_object(
      'ok', true,
      'authenticated', true,
      'role', 'siswa',
      'token', trim(p_token),
      'student', jsonb_build_object(
        'id', v_student.id,
        'username', v_student.username,
        'displayName', v_student.display_name,
        'classroomCode', v_student.classroom_code
      ),
      'classroom', public._iv_build_classroom_json(v_student.classroom_id),
      'activeFase', coalesce(v_student.cls_fase, v_student.active_fase),
      'progress', v_student.progress_data,
      'customPackage', v_student.cls_custom_package
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'authenticated', false);
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_logout(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF p_token IS NOT NULL THEN
    DELETE FROM public.app_sessions WHERE token = trim(p_token);
  END IF;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. ADMIN RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.iv_admin_update_self(
  p_token text,
  p_username text DEFAULT NULL,
  p_display_name text DEFAULT NULL,
  p_new_password text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_admin public.admin_accounts%ROWTYPE;
  v_uname text;
  v_name text;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses admin diperlukan.');
  END IF;

  SELECT * INTO v_admin FROM public.admin_accounts WHERE id = v_sess.account_id LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Admin tidak ditemukan.');
  END IF;

  v_uname := CASE WHEN p_username IS NOT NULL AND trim(p_username) <> '' THEN public._iv_normalize_username(p_username) ELSE v_admin.username END;
  v_name := CASE WHEN p_display_name IS NOT NULL AND trim(p_display_name) <> '' THEN left(trim(p_display_name), 60) ELSE v_admin.display_name END;

  IF p_new_password IS NOT NULL AND p_new_password <> '' AND length(p_new_password) < 6 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Password baru minimal 6 karakter.');
  END IF;

  IF v_uname <> v_admin.username AND EXISTS (SELECT 1 FROM public.admin_accounts WHERE username = v_uname AND id <> v_admin.id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Username admin sudah dipakai.');
  END IF;

  UPDATE public.admin_accounts
  SET username = v_uname,
      display_name = v_name,
      password_hash = CASE WHEN p_new_password IS NOT NULL AND p_new_password <> '' THEN extensions.crypt(p_new_password, extensions.gen_salt('bf')) ELSE password_hash END,
      updated_at = now()
  WHERE id = v_admin.id
  RETURNING * INTO v_admin;

  RETURN jsonb_build_object(
    'ok', true,
    'admin', jsonb_build_object('id', v_admin.id, 'username', v_admin.username, 'displayName', v_admin.display_name)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_admin_list_teachers(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses admin diperlukan.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'teachers', public._iv_list_teachers_json());
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_admin_save_teachers(p_token text, p_teachers jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_item jsonb;
  v_uname text;
  v_name text;
  v_school text;
  v_pw text;
  v_saved integer := 0;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses admin diperlukan.');
  END IF;
  IF jsonb_typeof(coalesce(p_teachers, '[]'::jsonb)) <> 'array' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Format data guru tidak valid.');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_teachers) LOOP
    v_name := left(trim(coalesce(v_item->>'displayName', '')), 60);
    v_school := left(trim(coalesce(v_item->>'schoolName', '')), 80);
    v_pw := coalesce(v_item->>'password', '');
    v_uname := public._iv_normalize_username(coalesce(nullif(v_item->>'username', ''), v_name));
    IF v_name = '' OR length(v_uname) < 2 OR length(v_pw) < 4 THEN
      CONTINUE;
    END IF;
    INSERT INTO public.teacher_accounts (username, display_name, school_name, password_hash, is_active)
    VALUES (v_uname, v_name, v_school, extensions.crypt(v_pw, extensions.gen_salt('bf')), true)
    ON CONFLICT (username) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      school_name = EXCLUDED.school_name,
      password_hash = EXCLUDED.password_hash,
      is_active = true,
      updated_at = now();
    v_saved := v_saved + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'savedCount', v_saved, 'teachers', public._iv_list_teachers_json());
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_admin_toggle_teacher(
  p_token text,
  p_teacher_id integer,
  p_is_active boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses admin diperlukan.');
  END IF;
  UPDATE public.teacher_accounts
  SET is_active = coalesce(p_is_active, true), updated_at = now()
  WHERE id = p_teacher_id;
  IF NOT coalesce(p_is_active, true) THEN
    DELETE FROM public.app_sessions WHERE role = 'guru' AND account_id = p_teacher_id;
  END IF;
  RETURN jsonb_build_object('ok', true, 'teachers', public._iv_list_teachers_json());
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_admin_delete_teacher(p_token text, p_teacher_id integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'admin' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Akses admin diperlukan.');
  END IF;
  DELETE FROM public.app_sessions WHERE role = 'guru' AND account_id = p_teacher_id;
  DELETE FROM public.teacher_accounts WHERE id = p_teacher_id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 5. TEACHER & CLASSROOM RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.iv_teacher_list_classrooms(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'classrooms', public._iv_list_teacher_classrooms_json(v_sess.account_id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_create_classroom(
  p_token text,
  p_title text,
  p_teacher_name text,
  p_fase text DEFAULT 'sd-b',
  p_code text DEFAULT NULL,
  p_custom_package jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_title text := left(trim(coalesce(p_title, '')), 60);
  v_teacher_name text := left(trim(coalesce(p_teacher_name, '')), 60);
  v_fase text := public._iv_valid_fase(p_fase);
  v_code text := public._iv_normalize_code(p_code);
  v_existing public.classrooms%ROWTYPE;
  v_saved_id integer;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;
  IF v_title = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Nama kelas wajib diisi.');
  END IF;
  IF v_teacher_name = '' THEN
    v_teacher_name := 'Guru PAI';
  END IF;

  IF v_code = '' THEN
    v_code := public._iv_generate_class_code();
  ELSIF v_code = 'UMUM' OR length(v_code) < 3 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode kelas minimal 3 karakter dan tidak boleh UMUM.');
  END IF;

  SELECT * INTO v_existing FROM public.classrooms WHERE code = v_code LIMIT 1;
  IF FOUND THEN
    IF v_existing.owner_teacher_id <> v_sess.account_id THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Kode kelas tersebut sudah dipakai guru lain.');
    END IF;
    UPDATE public.classrooms
    SET title = v_title,
        teacher_name = v_teacher_name,
        fase = v_fase,
        custom_package = p_custom_package,
        updated_at = now()
    WHERE id = v_existing.id
    RETURNING id INTO v_saved_id;
  ELSE
    INSERT INTO public.classrooms (code, owner_teacher_id, title, teacher_name, fase, custom_package)
    VALUES (v_code, v_sess.account_id, v_title, v_teacher_name, v_fase, p_custom_package)
    RETURNING id INTO v_saved_id;
  END IF;

  RETURN jsonb_build_object('ok', true, 'classroom', public._iv_build_classroom_json(v_saved_id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_update_classroom(
  p_token text,
  p_current_code text,
  p_new_code text DEFAULT NULL,
  p_title text DEFAULT NULL,
  p_teacher_name text DEFAULT NULL,
  p_fase text DEFAULT NULL,
  p_custom_package jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_cur_code text := public._iv_normalize_code(p_current_code);
  v_target_code text;
  v_existing public.classrooms%ROWTYPE;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;

  SELECT * INTO v_existing FROM public.classrooms WHERE code = v_cur_code LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;
  IF v_existing.owner_teacher_id <> v_sess.account_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak memiliki akses mengubah kelas ini.');
  END IF;

  v_target_code := CASE
    WHEN p_new_code IS NOT NULL AND trim(p_new_code) <> '' THEN public._iv_normalize_code(p_new_code)
    ELSE v_existing.code
  END;

  IF v_target_code = 'UMUM' OR length(v_target_code) < 3 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode kelas minimal 3 karakter.');
  END IF;
  IF v_target_code <> v_existing.code AND EXISTS (SELECT 1 FROM public.classrooms WHERE code = v_target_code AND id <> v_existing.id) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kode kelas sudah digunakan kelas lain.');
  END IF;

  UPDATE public.classrooms
  SET code = v_target_code,
      title = coalesce(nullif(left(trim(coalesce(p_title, '')), 60), ''), title),
      teacher_name = coalesce(nullif(left(trim(coalesce(p_teacher_name, '')), 60), ''), teacher_name),
      fase = CASE WHEN p_fase IS NOT NULL THEN public._iv_valid_fase(p_fase) ELSE fase END,
      custom_package = p_custom_package,
      updated_at = now()
  WHERE id = v_existing.id;

  RETURN jsonb_build_object(
    'ok', true,
    'previousCode', v_cur_code,
    'classroom', public._iv_build_classroom_json(v_existing.id)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_delete_classroom(p_token text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_code text := public._iv_normalize_code(p_code);
  v_existing public.classrooms%ROWTYPE;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;

  SELECT * INTO v_existing FROM public.classrooms WHERE code = v_code LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;
  IF v_existing.owner_teacher_id <> v_sess.account_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak memiliki akses menghapus kelas ini.');
  END IF;

  DELETE FROM public.app_sessions
  WHERE role = 'siswa'
    AND account_id IN (SELECT id FROM public.student_accounts WHERE classroom_id = v_existing.id);

  DELETE FROM public.classrooms WHERE id = v_existing.id;
  RETURN jsonb_build_object('ok', true, 'deletedCode', v_code);
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_list_students(p_token text, p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_cls public.classrooms%ROWTYPE;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;
  SELECT * INTO v_cls FROM public.classrooms WHERE code = public._iv_normalize_code(p_code) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;
  IF v_cls.owner_teacher_id <> v_sess.account_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak memiliki akses ke kelas ini.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'accounts', public._iv_list_student_accounts_json(v_cls.id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_save_students(
  p_token text,
  p_code text,
  p_students jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_cls public.classrooms%ROWTYPE;
  v_item jsonb;
  v_name text;
  v_uname text;
  v_pw text;
  v_saved integer := 0;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;
  SELECT * INTO v_cls FROM public.classrooms WHERE code = public._iv_normalize_code(p_code) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;
  IF v_cls.owner_teacher_id <> v_sess.account_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak memiliki akses ke kelas ini.');
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(coalesce(p_students, '[]'::jsonb)) LOOP
    v_name := left(trim(coalesce(v_item->>'displayName', '')), 48);
    v_pw := coalesce(v_item->>'password', '');
    v_uname := public._iv_normalize_username(coalesce(nullif(v_item->>'username', ''), v_name));
    IF v_name = '' OR length(v_uname) < 2 OR length(v_pw) < 4 THEN
      CONTINUE;
    END IF;
    INSERT INTO public.student_accounts (classroom_id, username, display_name, password_hash, active_fase)
    VALUES (v_cls.id, v_uname, v_name, extensions.crypt(v_pw, extensions.gen_salt('bf')), v_cls.fase)
    ON CONFLICT (classroom_id, username) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      password_hash = EXCLUDED.password_hash,
      updated_at = now();
    v_saved := v_saved + 1;
  END LOOP;

  RETURN jsonb_build_object('ok', true, 'savedCount', v_saved, 'accounts', public._iv_list_student_accounts_json(v_cls.id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_teacher_delete_student(
  p_token text,
  p_code text,
  p_account_id integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
  v_cls public.classrooms%ROWTYPE;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'guru' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk dengan akun Guru.');
  END IF;
  SELECT * INTO v_cls FROM public.classrooms WHERE code = public._iv_normalize_code(p_code) LIMIT 1;
  IF NOT FOUND OR v_cls.owner_teacher_id <> v_sess.account_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak memiliki akses ke kelas ini.');
  END IF;

  DELETE FROM public.app_sessions WHERE role = 'siswa' AND account_id = p_account_id;
  DELETE FROM public.student_accounts WHERE id = p_account_id AND classroom_id = v_cls.id;
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 6. PUBLIC CLASSROOM & STUDENT PROGRESS RPCs
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.iv_get_classroom(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_cls public.classrooms%ROWTYPE;
BEGIN
  SELECT * INTO v_cls FROM public.classrooms WHERE code = public._iv_normalize_code(p_code) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'classroom', public._iv_build_classroom_json(v_cls.id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_classroom_upsert_member(
  p_code text,
  p_member jsonb,
  p_token text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_cls public.classrooms%ROWTYPE;
  v_sess record;
  v_stu_acc_id integer := NULL;
  v_student_id text := left(trim(coalesce(p_member->>'studentId', '')), 64);
  v_name text := left(trim(coalesce(p_member->>'name', 'Siswa')), 48);
  v_avatar jsonb := coalesce(p_member->'avatar', '{}'::jsonb);
BEGIN
  SELECT * INTO v_cls FROM public.classrooms WHERE code = public._iv_normalize_code(p_code) LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Kelas tidak ditemukan.');
  END IF;

  IF p_token IS NOT NULL THEN
    SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
    IF FOUND AND v_sess.role = 'siswa' THEN
      IF EXISTS (SELECT 1 FROM public.student_accounts WHERE id = v_sess.account_id AND classroom_id = v_cls.id) THEN
        v_stu_acc_id := v_sess.account_id;
        v_student_id := 'stu-' || v_stu_acc_id::text;
      END IF;
    END IF;
  END IF;

  IF v_stu_acc_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk sebagai siswa kelas ini.');
  END IF;

  INSERT INTO public.classroom_members (
    classroom_id, student_account_id, student_id, name, avatar,
    level, xp, coins, buildings_done, avg_score, best_arena,
    books_count, kavling_count, weak_topics, last_active
  )
  VALUES (
    v_cls.id, v_stu_acc_id, v_student_id, v_name, v_avatar,
    greatest(1, coalesce((p_member->>'level')::integer, 1)),
    greatest(0, coalesce((p_member->>'xp')::integer, 0)),
    greatest(0, coalesce((p_member->>'coins')::integer, 60)),
    greatest(0, coalesce((p_member->>'buildingsDone')::integer, 0)),
    least(100, greatest(0, coalesce((p_member->>'avgScore')::integer, 0))),
    greatest(0, coalesce((p_member->>'bestArena')::integer, 0)),
    greatest(0, coalesce((p_member->>'booksCount')::integer, 0)),
    greatest(0, coalesce((p_member->>'kavlingCount')::integer, 0)),
    coalesce(p_member->'weakTopics', '[]'::jsonb),
    now()
  )
  ON CONFLICT (classroom_id, student_account_id) DO UPDATE SET
    student_id = EXCLUDED.student_id,
    name = EXCLUDED.name,
    avatar = EXCLUDED.avatar,
    level = EXCLUDED.level,
    xp = EXCLUDED.xp,
    coins = EXCLUDED.coins,
    buildings_done = EXCLUDED.buildings_done,
    avg_score = EXCLUDED.avg_score,
    best_arena = EXCLUDED.best_arena,
    books_count = EXCLUDED.books_count,
    kavling_count = EXCLUDED.kavling_count,
    weak_topics = EXCLUDED.weak_topics,
    last_active = now();

  RETURN jsonb_build_object('ok', true, 'classroom', public._iv_build_classroom_json(v_cls.id));
END;
$$;

CREATE OR REPLACE FUNCTION public.iv_student_save_progress(
  p_token text,
  p_active_fase text,
  p_progress jsonb,
  p_custom_package jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_sess record;
BEGIN
  SELECT * INTO v_sess FROM public._iv_resolve_session(p_token) LIMIT 1;
  IF NOT FOUND OR v_sess.role <> 'siswa' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Silakan masuk sebagai siswa.');
  END IF;

  UPDATE public.student_accounts
  SET active_fase = public._iv_valid_fase(p_active_fase),
      progress_data = p_progress,
      updated_at = now()
  WHERE id = v_sess.account_id;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- -----------------------------------------------------------------------------
-- 7. GRANT ONLY SAFE PUBLIC RPCs TO anon/authenticated
-- -----------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION public.iv_admin_status() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_setup(text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_unified_login(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_get_session(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_logout(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_update_self(text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_list_teachers(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_save_teachers(text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_toggle_teacher(text, integer, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_admin_delete_teacher(text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_list_classrooms(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_create_classroom(text, text, text, text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_update_classroom(text, text, text, text, text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_delete_classroom(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_list_students(text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_save_students(text, text, jsonb) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_teacher_delete_student(text, text, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_get_classroom(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_classroom_upsert_member(text, jsonb, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.iv_student_save_progress(text, text, jsonb, jsonb) TO anon, authenticated;
