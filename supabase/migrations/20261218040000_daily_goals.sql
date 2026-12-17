-- 날짜별 학습 목표 테이블 및 원자적 목표 저장 RPC

CREATE TABLE IF NOT EXISTS public.daily_goals (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  goal_date date NOT NULL,
  target_words integer NOT NULL CHECK (target_words BETWEEN 1 AND 200),
  version integer NOT NULL DEFAULT 1 CHECK (version > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, goal_date)
);

-- 명시적 GRANT (AGENTS.md 규칙 준수)
GRANT SELECT, INSERT, UPDATE ON TABLE public.daily_goals TO anon, authenticated;

-- RLS 활성화
ALTER TABLE public.daily_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "daily_goals_select_own" ON public.daily_goals;
CREATE POLICY "daily_goals_select_own" ON public.daily_goals
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_goals_insert_own" ON public.daily_goals;
CREATE POLICY "daily_goals_insert_own" ON public.daily_goals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "daily_goals_update_own" ON public.daily_goals;
CREATE POLICY "daily_goals_update_own" ON public.daily_goals
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 오늘의 적용 목표 + 기본 목표를 원자적으로 저장하는 RPC
CREATE OR REPLACE FUNCTION public.save_daily_goal(
  p_goal_date date,
  p_target_words integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_target_words < 1 OR p_target_words > 200 THEN
    RAISE EXCEPTION 'Target words must be between 1 and 200';
  END IF;

  INSERT INTO public.user_settings (user_id, daily_goal, updated_at)
  VALUES (v_user_id, p_target_words, now())
  ON CONFLICT (user_id) DO UPDATE
  SET daily_goal = EXCLUDED.daily_goal,
      updated_at = now();

  INSERT INTO public.daily_goals (user_id, goal_date, target_words, updated_at)
  VALUES (v_user_id, p_goal_date, p_target_words, now())
  ON CONFLICT (user_id, goal_date) DO UPDATE
  SET target_words = EXCLUDED.target_words,
      version = public.daily_goals.version + 1,
      updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.save_daily_goal(date, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.save_daily_goal(date, integer) TO authenticated;
