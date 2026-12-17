-- 사용자별 개인화 테이블, 제약 조건, GRANT, RLS 정책 및 원자적 저장 RPC

-- 1. 사용자 설정 (사용자당 1행)
CREATE TABLE IF NOT EXISTS public.user_settings (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  daily_goal integer NOT NULL DEFAULT 20 CHECK (daily_goal > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. 학습 회차
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day text NOT NULL,
  session_type text NOT NULL CHECK (session_type IN ('all', 'review')),
  word_ids bigint[] NOT NULL DEFAULT '{}',
  current_index integer NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed')),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  started_at timestamptz NOT NULL DEFAULT now(),
  last_activity_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_status
  ON public.study_sessions (user_id, status, last_activity_at DESC);

CREATE INDEX IF NOT EXISTS idx_study_sessions_user_day
  ON public.study_sessions (user_id, day, started_at DESC);

-- 3. 회차별 단어 평가
CREATE TABLE IF NOT EXISTS public.study_evaluations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.study_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word_id bigint NOT NULL REFERENCES public.word("순번") ON DELETE CASCADE,
  evaluation text NOT NULL CHECK (evaluation IN ('known', 'review')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (session_id, word_id)
);

CREATE INDEX IF NOT EXISTS idx_study_evaluations_user_created
  ON public.study_evaluations (user_id, created_at DESC);

-- 4. 단어별 최신 학습 상태
CREATE TABLE IF NOT EXISTS public.user_word_status (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word_id bigint NOT NULL REFERENCES public.word("순번") ON DELETE CASCADE,
  latest_evaluation text NOT NULL CHECK (latest_evaluation IN ('known', 'review')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, word_id)
);

CREATE INDEX IF NOT EXISTS idx_user_word_status_user_eval
  ON public.user_word_status (user_id, latest_evaluation);

-- 5. 저장한 단어
CREATE TABLE IF NOT EXISTS public.saved_words (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word_id bigint NOT NULL REFERENCES public.word("순번") ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, word_id)
);

-- 명시적 GRANT (AGENTS.md 규칙 준수)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_settings TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.study_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.study_evaluations TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_word_status TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.saved_words TO anon, authenticated;

-- RLS 활성화
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_evaluations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_word_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_words ENABLE ROW LEVEL SECURITY;

-- user_settings 정책 (authenticated 본인만)
DROP POLICY IF EXISTS "user_settings_select_own" ON public.user_settings;
CREATE POLICY "user_settings_select_own" ON public.user_settings
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_insert_own" ON public.user_settings;
CREATE POLICY "user_settings_insert_own" ON public.user_settings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_update_own" ON public.user_settings;
CREATE POLICY "user_settings_update_own" ON public.user_settings
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_settings_delete_own" ON public.user_settings;
CREATE POLICY "user_settings_delete_own" ON public.user_settings
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- study_sessions 정책 (authenticated 본인만)
DROP POLICY IF EXISTS "study_sessions_select_own" ON public.study_sessions;
CREATE POLICY "study_sessions_select_own" ON public.study_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_insert_own" ON public.study_sessions;
CREATE POLICY "study_sessions_insert_own" ON public.study_sessions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_update_own" ON public.study_sessions;
CREATE POLICY "study_sessions_update_own" ON public.study_sessions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_sessions_delete_own" ON public.study_sessions;
CREATE POLICY "study_sessions_delete_own" ON public.study_sessions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- study_evaluations 정책 (본인 소유 + 본인 회차에만 기록 가능)
DROP POLICY IF EXISTS "study_evaluations_select_own" ON public.study_evaluations;
CREATE POLICY "study_evaluations_select_own" ON public.study_evaluations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "study_evaluations_insert_own" ON public.study_evaluations;
CREATE POLICY "study_evaluations_insert_own" ON public.study_evaluations
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.study_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "study_evaluations_update_own" ON public.study_evaluations;
CREATE POLICY "study_evaluations_update_own" ON public.study_evaluations
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.study_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "study_evaluations_delete_own" ON public.study_evaluations;
CREATE POLICY "study_evaluations_delete_own" ON public.study_evaluations
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- user_word_status 정책 (authenticated 본인만)
DROP POLICY IF EXISTS "user_word_status_select_own" ON public.user_word_status;
CREATE POLICY "user_word_status_select_own" ON public.user_word_status
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_word_status_insert_own" ON public.user_word_status;
CREATE POLICY "user_word_status_insert_own" ON public.user_word_status
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_word_status_update_own" ON public.user_word_status;
CREATE POLICY "user_word_status_update_own" ON public.user_word_status
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "user_word_status_delete_own" ON public.user_word_status;
CREATE POLICY "user_word_status_delete_own" ON public.user_word_status
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- saved_words 정책 (authenticated 본인만)
DROP POLICY IF EXISTS "saved_words_select_own" ON public.saved_words;
CREATE POLICY "saved_words_select_own" ON public.saved_words
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_words_insert_own" ON public.saved_words;
CREATE POLICY "saved_words_insert_own" ON public.saved_words
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "saved_words_delete_own" ON public.saved_words;
CREATE POLICY "saved_words_delete_own" ON public.saved_words
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 원자적 평가 저장 + 동시성 버전 검사 RPC (SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.save_study_evaluation(
  p_session_id uuid,
  p_word_id bigint,
  p_evaluation text,
  p_next_index integer,
  p_is_completed boolean,
  p_expected_version integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_new_version integer;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  UPDATE public.study_sessions
  SET
    current_index = p_next_index,
    status = CASE WHEN p_is_completed THEN 'completed' ELSE 'in_progress' END,
    completed_at = CASE WHEN p_is_completed THEN now() ELSE completed_at END,
    last_activity_at = now(),
    version = version + 1
  WHERE id = p_session_id
    AND user_id = v_user_id
    AND version = p_expected_version
  RETURNING version INTO v_new_version;

  IF v_new_version IS NULL THEN
    RAISE EXCEPTION 'Session conflict or not found';
  END IF;

  INSERT INTO public.study_evaluations (session_id, user_id, word_id, evaluation)
  VALUES (p_session_id, v_user_id, p_word_id, p_evaluation)
  ON CONFLICT (session_id, word_id) DO UPDATE
  SET evaluation = EXCLUDED.evaluation,
      updated_at = now();

  INSERT INTO public.user_word_status (user_id, word_id, latest_evaluation, updated_at)
  VALUES (v_user_id, p_word_id, p_evaluation, now())
  ON CONFLICT (user_id, word_id) DO UPDATE
  SET latest_evaluation = EXCLUDED.latest_evaluation,
      updated_at = now();

  RETURN v_new_version;
END;
$$;
