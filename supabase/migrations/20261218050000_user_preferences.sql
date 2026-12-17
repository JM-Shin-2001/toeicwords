-- user_settings 테이블에 학습 환경 설정 및 동시성 버전 컬럼 추가
ALTER TABLE public.user_settings
  ADD COLUMN IF NOT EXISTS keyboard_shortcuts boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS card_font_size text NOT NULL DEFAULT 'normal' CHECK (card_font_size IN ('normal', 'large')),
  ADD COLUMN IF NOT EXISTS card_transitions boolean NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS version integer NOT NULL DEFAULT 1 CHECK (version > 0);
