-- 단어 테스트 회차 및 문항/답변 테이블, GRANT, RLS, 서버 채점 RPC

CREATE TABLE IF NOT EXISTS public.test_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  day text NOT NULL,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted')),
  question_count integer NOT NULL CHECK (question_count > 0),
  current_index integer NOT NULL DEFAULT 0 CHECK (current_index >= 0),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  correct_count integer,
  score numeric(5, 1),
  started_at timestamptz NOT NULL DEFAULT now(),
  submitted_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_test_sessions_user_status
  ON public.test_sessions (user_id, status, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_test_sessions_user_day_submitted
  ON public.test_sessions (user_id, day, submitted_at DESC);

CREATE TABLE IF NOT EXISTS public.test_questions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id uuid NOT NULL REFERENCES public.test_sessions(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  question_order integer NOT NULL CHECK (question_order >= 0),
  word_id bigint NOT NULL REFERENCES public.word("순번") ON DELETE CASCADE,
  word text NOT NULL,
  options jsonb NOT NULL,
  correct_option_id text NOT NULL,
  selected_option_id text,
  is_correct boolean,
  UNIQUE (session_id, question_order)
);

CREATE INDEX IF NOT EXISTS idx_test_questions_session
  ON public.test_questions (session_id, question_order ASC);

-- 명시적 GRANT (AGENTS.md 규칙 준수)
GRANT SELECT, INSERT, UPDATE ON TABLE public.test_sessions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.test_questions TO anon, authenticated;

-- RLS 활성화
ALTER TABLE public.test_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions ENABLE ROW LEVEL SECURITY;

-- test_sessions 정책 (authenticated 본인만)
DROP POLICY IF EXISTS "test_sessions_select_own" ON public.test_sessions;
CREATE POLICY "test_sessions_select_own" ON public.test_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "test_sessions_insert_own" ON public.test_sessions;
CREATE POLICY "test_sessions_insert_own" ON public.test_sessions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "test_sessions_update_own_in_progress" ON public.test_sessions;
CREATE POLICY "test_sessions_update_own_in_progress" ON public.test_sessions
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND status = 'in_progress')
  WITH CHECK (auth.uid() = user_id AND status = 'in_progress');

-- test_questions 정책 (authenticated 본인만, 제출 완료 후 수정 불가)
DROP POLICY IF EXISTS "test_questions_select_own" ON public.test_questions;
CREATE POLICY "test_questions_select_own" ON public.test_questions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "test_questions_insert_own" ON public.test_questions;
CREATE POLICY "test_questions_insert_own" ON public.test_questions
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.test_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid() AND s.status = 'in_progress'
    )
  );

DROP POLICY IF EXISTS "test_questions_update_own_in_progress" ON public.test_questions;
CREATE POLICY "test_questions_update_own_in_progress" ON public.test_questions
  FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.test_sessions s
      WHERE s.id = session_id AND s.user_id = auth.uid() AND s.status = 'in_progress'
    )
  )
  WITH CHECK (auth.uid() = user_id);

-- 답변 저장 + 버전 검사 RPC
CREATE OR REPLACE FUNCTION public.save_test_answer(
  p_session_id uuid,
  p_question_id uuid,
  p_selected_option_id text,
  p_next_index integer,
  p_expected_version integer
)
RETURNS integer
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_new_version integer;
  v_valid_option boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.test_questions q
    CROSS JOIN LATERAL jsonb_array_elements(q.options) AS opt
    WHERE q.id = p_question_id
      AND q.session_id = p_session_id
      AND q.user_id = v_user_id
      AND opt ->> 'id' = p_selected_option_id
  ) INTO v_valid_option;

  IF NOT v_valid_option THEN
    RAISE EXCEPTION 'Invalid option';
  END IF;

  UPDATE public.test_sessions
  SET current_index = p_next_index,
      version = version + 1
  WHERE id = p_session_id
    AND user_id = v_user_id
    AND status = 'in_progress'
    AND version = p_expected_version
  RETURNING version INTO v_new_version;

  IF v_new_version IS NULL THEN
    RAISE EXCEPTION 'Session conflict or already submitted';
  END IF;

  UPDATE public.test_questions
  SET selected_option_id = p_selected_option_id
  WHERE id = p_question_id
    AND session_id = p_session_id
    AND user_id = v_user_id;

  RETURN v_new_version;
END;
$$;

-- 서버 채점 및 원자적 제출 확정 RPC
CREATE OR REPLACE FUNCTION public.submit_test_session(
  p_session_id uuid,
  p_expected_version integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_status text;
  v_question_count integer;
  v_correct_count integer;
  v_score numeric(5, 1);
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  SELECT status, question_count
  INTO v_status, v_question_count
  FROM public.test_sessions
  WHERE id = p_session_id AND user_id = v_user_id
  FOR UPDATE;

  IF v_status IS NULL THEN
    RAISE EXCEPTION 'Test session not found';
  END IF;

  IF v_status = 'submitted' THEN
    RETURN;
  END IF;

  UPDATE public.test_questions
  SET is_correct = (selected_option_id IS NOT NULL AND selected_option_id = correct_option_id)
  WHERE session_id = p_session_id AND user_id = v_user_id;

  SELECT count(*)::integer
  INTO v_correct_count
  FROM public.test_questions
  WHERE session_id = p_session_id AND user_id = v_user_id AND is_correct = true;

  v_score := ROUND((v_correct_count::numeric / GREATEST(v_question_count, 1)) * 100, 1);

  UPDATE public.test_sessions
  SET status = 'submitted',
      correct_count = v_correct_count,
      score = v_score,
      submitted_at = now(),
      version = version + 1
  WHERE id = p_session_id
    AND user_id = v_user_id
    AND status = 'in_progress'
    AND version = p_expected_version;
END;
$$;

REVOKE ALL ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_test_answer(uuid, uuid, text, integer, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.submit_test_session(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_test_session(uuid, integer) TO authenticated;
