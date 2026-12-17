-- user_settings 테이블에 목표 토익 점수 컬럼 추가
ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS target_score integer NOT NULL DEFAULT 850 CHECK (target_score BETWEEN 100 AND 990);
