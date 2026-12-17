-- public.word 테이블 접근 권한 및 RLS 정책 (AGENTS.md 규칙 준수)
-- PostgREST API 접근을 위한 명시적 GRANT
GRANT SELECT ON TABLE public.word TO anon, authenticated;

-- RLS 활성화
ALTER TABLE public.word ENABLE ROW LEVEL SECURITY;

-- 인증된 사용자(authenticated)만 공용 단어 원본 읽기 허용
DROP POLICY IF EXISTS "Authenticated users can read words" ON public.word;
CREATE POLICY "Authenticated users can read words"
  ON public.word
  FOR SELECT
  TO authenticated
  USING (true);
