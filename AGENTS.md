<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# 프로젝트 작업 지침 (AGENTS.md)

## 1. 프로젝트 개요

- **목적**: 토익 단어 학습 웹사이트(`toeic_words`) 개발
- **주요 목표 기능**: 학습 홈, 단어 학습, 내 단어장, 복습하기, 단어 테스트, 학습 기록 (현재 기본 스캐폴딩 상태이며, 미구현 기능은 구현된 것처럼 설명하지 않는다)
- **기본 언어**: 사용자에게 표시되는 UI 텍스트 및 메시지는 한국어를 기본으로 한다.
- **기술 스택** (`package.json` 기준):
  - **프레임워크**: Next.js `16.5.3` (App Router, `app/`)
  - **UI / 언어**: React `19.3.1`, TypeScript `^5`
  - **스타일링**: Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`)
  - **백엔드 / 인증**: `@supabase/supabase-js` `^2.120.1`, `@supabase/ssr` `^0.12.7`
  - **린트**: ESLint `^10`, `eslint-config-next` `16.5.3`

## 2. 작업 기본 원칙

- 작업 전 관련 파일을 먼저 읽어 기존 구현 방식과 구조를 파악한다.
- 요청받은 범위에 집중하고, 관련 없는 기존 코드나 사용자가 수정한 코드는 임의로 변경하지 않는다.
- 기존 컴포넌트와 유틸리티(`lib/supabase/` 등)를 우선 재사용한다.
- 새 의존성 추가는 필요성을 확인한 뒤 최소화한다.
- 명시적 요청 없이 주요 패키지 업그레이드, 파일 대량 삭제, 데이터 초기화를 수행하지 않는다.
- 작업을 막는 불확실성이 없다면 기존 프로젝트 방식에 맞춰 진행한다.

## 3. Next.js 및 코드 작성 규칙

- Next.js 관련 코드를 작성하기 전에 `node_modules/next/dist/docs/`의 해당 가이드를 먼저 확인한다.
- 설치된 버전(`16.5.3`)의 API와 규칙을 우선하며 오래된 예제를 그대로 사용하지 않는다.
- `app/` 디렉터리 기반의 App Router 라우팅 구조와 기존 파일 배치 방식을 준수한다.
- TypeScript를 사용하며 불필요한 `any` 사용을 지양한다.
- **서버 컴포넌트(Server Component)** 를 기본으로 사용하고, 브라우저 API나 사용자 상호작용이 필요한 부분만 `'use client'` 클라이언트 컴포넌트로 분리한다.
- 서버 전용 코드 및 비밀 정보가 클라이언트 번들에 포함되지 않도록 분리한다.
- 프로젝트에 적용된 네이밍, 포맷팅, import 규칙(`@/` 경로 별칭 등)을 유지한다.

## 4. UI 및 디자인 규칙

- 루트의 `래퍼런스.jpg`를 디자인 참고 자료로 활용한다.
- **기본 디자인 방향**: 짙은 남색 사이드바와 연두색 활성 메뉴를 기본으로 하되, `app/globals.css` 등 기존 디자인 토큰이 있으면 우선 적용한다.
- 데스크톱과 모바일 모두 사용 가능한 반응형 화면으로 구성한다.
- 아이콘은 프로젝트에 설치된 라이브러리를 우선 사용하고 스타일을 통일한다.
- 버튼, 링크, 입력 요소에 적절한 시맨틱 태그와 접근성 속성(`aria-*` 등)을 적용하고, 키보드 조작, 포커스 표시, 텍스트 대비를 고려한다.
- 실제 데이터와 예시(목업) 데이터를 코드에서 명확히 구분하여 추후 교체하기 쉽게 구성한다.

## 5. Supabase 사용 규칙

- 기존 클라이언트 유틸리티를 우선 활용한다:
  - 서버 컴포넌트/서버 액션용: `lib/supabase/server.ts` (`createClient`)
  - 클라이언트 컴포넌트용: `lib/supabase/client.ts` (`createClient`)
- 환경 변수는 `.env.local`에서 관리한다.
- 실제 API 키, 토큰, 비밀 값은 `AGENTS.md`, 소스 코드, 예제, 로그, 작업 보고에 절대 기록하지 않는다.
- `NEXT_PUBLIC_` 접두사가 붙은 환경 변수는 브라우저에 공개됨을 전제로 사용한다.
- `SUPABASE_SERVICE_ROLE_KEY`는 서버 전용으로만 관리하며 클라이언트에 전달하지 않는다.
- 일반 사용자 기능은 사용자 세션과 RLS가 적용된 클라이언트로 구현하며, 서비스 역할 키로 RLS를 우회하지 않는다.
- 환경 변수 예시 파일(`.env.example` 등)이 필요할 경우 실제 값 대신 자리표시자(placeholder)만 사용한다.

## 6. Supabase 테이블 및 접근 정책

테이블을 생성하거나 접근 권한을 구성할 때 아래 규칙을 반드시 적용한다:

- `anon`과 `authenticated` 역할(Role)이 PostgREST API를 통해 테이블에 접근할 수 있도록 명시적인 `GRANT` SQL 문(`SELECT`, `INSERT`, `UPDATE`, `DELETE` 등)을 반드시 포함한다.
- `SELECT`, `INSERT`, `UPDATE`, `DELETE` 권한은 실제 기능에 필요한 범위로만 부여한다.
- RLS(Row Level Security)를 반드시 활성화(`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`)한다.
- 데이터 읽기와 쓰기는 `authenticated` 역할만 허용하는 Policy로 제한한다.
- `anon`에 `GRANT`가 있더라도 익명 접근을 허용하는 RLS Policy는 만들지 않는다.
- 사용자별 데이터는 `auth.uid()`와 소유자 컬럼을 비교하여 본인 데이터만 접근하도록 제한한다.
- `INSERT` 및 `UPDATE` 정책에는 필요한 `WITH CHECK` 조건을 포함한다.
- 공용 단어 데이터와 사용자별 학습 데이터를 구분하여 접근 정책을 설계한다.
- SQL 변경은 프로젝트의 마이그레이션 방식에 맞춰 파일로 남기며, 원격 데이터베이스에 실제 변경을 적용하는 작업은 요청에서 허용된 범위만 수행한다.

## 7. 검증 및 완료 보고

- `package.json`에 정의된 실제 검증 명령만 사용한다:
  - 개발 서버: `npm run dev` (PowerShell에서는 `npm.cmd run dev`)
  - 프로덕션 빌드: `npm run build`
  - 린트 검사: `npm run lint`
- 변경 내용에 맞는 빌드, 타입 검사, 린트를 실행하여 확인한다.
- UI 변경 시 가능한 환경에서 반응형 화면과 주요 상호작용을 확인한다.
- 수행하지 못한 검증은 실행한 것처럼 보고하지 않는다.
- 완료 보고에는 변경 내용, 검증 결과, 남아 있는 제한 사항을 간단히 정리하며, 비밀 키나 개인정보는 포함하지 않는다.
