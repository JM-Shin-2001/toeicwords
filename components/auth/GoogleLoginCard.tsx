"use client";

import { useAuth } from "@/components/auth/AuthProvider";

interface GoogleLoginCardProps {
  onClose?: () => void;
}

export function GoogleLoginCard({ onClose }: GoogleLoginCardProps) {
  const { signInWithGoogle } = useAuth();
  return (
    <div className="w-full max-w-sm rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl sm:p-8">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d4f068] text-xs font-extrabold text-[#161726]">
            TW
          </span>
          <span className="text-sm font-bold tracking-wide text-[#161726]">
            TOEIC WORDS
          </span>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#161726] focus-visible:outline-2 focus-visible:outline-[#161726]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      <div className="mt-6">
        <h2 className="text-xl font-bold tracking-tight text-[#161726]">
          시작하기
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Google 계정으로 간편하게 로그인하고 학습 기록을 이어가세요.
        </p>
      </div>

      <div className="mt-6">
        <button
          type="button"
          onClick={() => void signInWithGoogle()}
          className="inline-flex w-full items-center justify-center gap-3 rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-[#161726] shadow-xs transition-colors hover:bg-[#f5f6fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
        >
          <svg
            className="h-5 w-5 shrink-0"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>Google로 계속하기</span>
        </button>
      </div>
    </div>
  );
}
