"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { WordItem } from "@/lib/word-queries";

type Evaluation = "known" | "review";

interface StudySessionProps {
  dayLabel: string;
  initialWords: WordItem[];
  sessionId?: string;
  initialIndex?: number;
  initialVersion?: number;
  initialEvaluations?: Record<number, Evaluation>;
  isReviewMode?: boolean;
  onBackToList?: () => void;
}

export function StudySession({
  dayLabel,
  initialWords,
  sessionId,
  initialIndex = 0,
  initialVersion = 1,
  initialEvaluations = {},
  isReviewMode = false,
  onBackToList,
}: StudySessionProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [sessionWords, setSessionWords] = useState<WordItem[]>(initialWords);
  const [currentIndex, setCurrentIndex] = useState(
    initialWords.length > 0
      ? Math.min(Math.max(0, initialIndex), initialWords.length - 1)
      : 0
  );
  const [version, setVersion] = useState(initialVersion);
  const [isMeaningVisible, setIsMeaningVisible] = useState(false);
  const [evaluations, setEvaluations] = useState<Record<number, Evaluation>>(
    initialEvaluations
  );
  const [isCompleted, setIsCompleted] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const totalCount = sessionWords.length;
  const currentWord = totalCount > 0 ? sessionWords[currentIndex] : null;

  const { evaluatedCount, knownCount, reviewWords } = useMemo(() => {
    let known = 0;
    const reviewList: WordItem[] = [];
    let evaluated = 0;

    for (const w of sessionWords) {
      const status = evaluations[w.id];
      if (status) {
        evaluated += 1;
        if (status === "known") {
          known += 1;
        } else {
          reviewList.push(w);
        }
      }
    }

    return {
      evaluatedCount: evaluated,
      knownCount: known,
      reviewWords: reviewList,
    };
  }, [sessionWords, evaluations]);

  const progressPercent =
    totalCount > 0 ? Math.round((evaluatedCount / totalCount) * 100) : 0;

  const handleRevealMeaning = useCallback(() => {
    setIsMeaningVisible(true);
  }, []);

  const handleEvaluate = useCallback(
    async (choice: Evaluation) => {
      if (!currentWord || !isMeaningVisible || isCompleted || isSaving) {
        return;
      }

      const willComplete = currentIndex >= totalCount - 1;
      const nextIndex = willComplete ? currentIndex : currentIndex + 1;

      if (sessionId) {
        setIsSaving(true);
        setSaveError(null);
        const { data: newVersion, error } = await supabase.rpc(
          "save_study_evaluation",
          {
            p_session_id: sessionId,
            p_word_id: currentWord.id,
            p_evaluation: choice,
            p_next_index: nextIndex,
            p_is_completed: willComplete,
            p_expected_version: version,
          }
        );
        setIsSaving(false);

        if (error) {
          setSaveError(
            "저장 중 문제가 발생했거나 다른 기기에서 변경되었습니다. 다시 시도하거나 새로고침해 주세요."
          );
          return;
        }

        if (typeof newVersion === "number") {
          setVersion(newVersion);
        } else {
          setVersion((v) => v + 1);
        }
      }

      setEvaluations((prev) => ({
        ...prev,
        [currentWord.id]: choice,
      }));

      if (willComplete) {
        setIsCompleted(true);
        setIsMeaningVisible(false);
        router.refresh();
      } else {
        setCurrentIndex(nextIndex);
        setIsMeaningVisible(false);
      }
    },
    [
      currentWord,
      isMeaningVisible,
      isCompleted,
      isSaving,
      currentIndex,
      totalCount,
      sessionId,
      supabase,
      version,
      router,
    ]
  );

  const handlePrev = useCallback(() => {
    if (currentIndex <= 0 || isCompleted) {
      return;
    }
    setCurrentIndex((prev) => prev - 1);
    setIsMeaningVisible(false);
  }, [currentIndex, isCompleted]);

  const startReviewSession = () => {
    if (reviewWords.length === 0) {
      return;
    }
    setSessionWords(reviewWords);
    setCurrentIndex(0);
    setIsMeaningVisible(false);
    setEvaluations({});
    setIsCompleted(false);
  };

  const restartSameDay = () => {
    setSessionWords(initialWords);
    setCurrentIndex(0);
    setIsMeaningVisible(false);
    setEvaluations({});
    setIsCompleted(false);
  };

  const handleBackToList = () => {
    if (onBackToList) {
      onBackToList();
      return;
    }
    if (!isCompleted && evaluatedCount > 0 && !sessionId) {
      setShowExitConfirm(true);
      return;
    }
    router.push(isReviewMode ? "/review" : "/study");
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing) {
        return;
      }
      if (event.ctrlKey || event.altKey || event.metaKey) {
        return;
      }

      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return;
      }

      if (isCompleted) {
        return;
      }

      if (event.key === " " || event.key === "Enter") {
        if (target && (target.tagName === "BUTTON" || target.tagName === "A")) {
          return;
        }
        if (!isMeaningVisible) {
          event.preventDefault();
          handleRevealMeaning();
        }
      } else if (event.key === "ArrowLeft") {
        if (isMeaningVisible) {
          event.preventDefault();
          void handleEvaluate("review");
        }
      } else if (event.key === "ArrowRight") {
        if (isMeaningVisible) {
          event.preventDefault();
          void handleEvaluate("known");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isCompleted, isMeaningVisible, handleRevealMeaning, handleEvaluate]);

  if (isCompleted) {
    return (
      <div className="mx-auto w-full max-w-2xl space-y-6">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8">
          <span className="inline-flex rounded-full bg-[#eaf7b2] px-3.5 py-1 text-xs font-bold text-[#161726]">
            {dayLabel}
          </span>
          <h2 className="mt-4 text-2xl font-bold text-[#161726]">
            {isReviewMode ? "이번 복습을 마쳤어요!" : "이번 학습을 마쳤어요!"}
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">
            {reviewWords.length === 0
              ? "모두 알고 있어요로 평가했어요!"
              : "다시 볼 단어를 한 번 더 복습해보세요."}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-[#f5f6fa] p-4">
              <p className="text-xs text-slate-500">평가한 단어</p>
              <p className="mt-1 text-xl font-bold text-[#161726]">
                {evaluatedCount}개
              </p>
            </div>
            <div className="rounded-2xl bg-[#eaf7b2]/60 p-4">
              <p className="text-xs text-slate-600">알고 있어요</p>
              <p className="mt-1 text-xl font-bold text-[#161726]">
                {knownCount}개
              </p>
            </div>
            <div className="rounded-2xl bg-[#fde6dc]/70 p-4">
              <p className="text-xs text-slate-600">다시 볼래요</p>
              <p className="mt-1 text-xl font-bold text-[#161726]">
                {reviewWords.length}개
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            {reviewWords.length > 0 && (
              <button
                type="button"
                onClick={startReviewSession}
                className="inline-flex items-center justify-center rounded-full bg-[#d4f068] px-6 py-3 text-sm font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
              >
                다시 볼 단어 학습 ({reviewWords.length}개)
              </button>
            )}
            <button
              type="button"
              onClick={restartSameDay}
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-bold text-[#161726] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
            >
              같은 DAY 다시 학습
            </button>
            <Link
              href="/study"
              className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
            >
              DAY 목록으로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentEvaluation = currentWord ? evaluations[currentWord.id] : undefined;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-5">
      {/* 상단 진행 상태 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-[#eaf7b2] px-3 py-1 text-xs font-bold text-[#161726]">
              {dayLabel}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              진행 위치 {currentIndex + 1} / {totalCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">
              · 평가 완료 {evaluatedCount} / {totalCount}
            </span>
          </div>

          <button
            type="button"
            onClick={handleBackToList}
            className="text-xs font-semibold text-slate-500 underline-offset-4 hover:text-[#161726] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
          >
            DAY 목록으로 돌아가기
          </button>
        </div>

        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="단어 학습 평가 진행률"
        >
          <div
            className="h-full rounded-full bg-[#d4f068] transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {showExitConfirm && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
            <span>
              진행 중인 학습 상태는 저장되지 않고 초기화됩니다. 이동할까요?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="rounded-lg px-2.5 py-1 font-semibold hover:bg-amber-100"
              >
                계속 학습
              </button>
              <Link
                href="/study"
                className="rounded-lg bg-[#161726] px-3 py-1 font-semibold text-white"
              >
                목록으로 이동
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 스크린 리더 안내 */}
      <div className="sr-only" aria-live="polite">
        {currentWord
          ? `${currentIndex + 1} / ${totalCount}, ${currentWord.word}${
              isMeaningVisible ? `, ${currentWord.meaning}` : ""
            }`
          : ""}
      </div>

      {/* 학습 카드 */}
      <article className="flex min-h-[320px] flex-col justify-between rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-opacity duration-150 motion-reduce:transition-none sm:min-h-[360px] sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-slate-400">{dayLabel}</span>
          {currentEvaluation && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                currentEvaluation === "known"
                  ? "bg-[#eaf7b2] text-[#161726]"
                  : "bg-[#fde6dc] text-[#161726]"
              }`}
            >
              {currentEvaluation === "known" ? "알고 있어요" : "다시 볼래요"}
            </span>
          )}
          {saveError && (
            <p className="mt-3 text-center text-xs font-semibold text-red-600">
              {saveError}
            </p>
          )}
        </div>

        <div className="my-auto py-8 text-center">
          <p className="break-words text-3xl font-extrabold tracking-tight text-[#161726] sm:text-4xl">
            {currentWord?.word}
          </p>

          {isMeaningVisible ? (
            <p className="mt-5 break-words text-lg font-medium text-slate-700 sm:text-xl">
              {currentWord?.meaning}
            </p>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              뜻을 떠올려보세요.
            </p>
          )}
          {saveError && (
            <p className="mt-3 text-center text-xs font-semibold text-red-600">
              {saveError}
            </p>
          )}
        </div>

        <div className="pt-2">
          {!isMeaningVisible ? (
            <button
              type="button"
              onClick={handleRevealMeaning}
              className="inline-flex w-full items-center justify-center rounded-full bg-[#161726] px-6 py-3.5 text-sm font-bold text-white transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
            >
              뜻 확인하기
            </button>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleEvaluate("review")}
                className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-3.5 text-sm font-bold text-[#161726] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] disabled:opacity-50"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
                  <path d="M21 3v5h-5" />
                </svg>
                <span>다시 볼래요</span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleEvaluate("known")}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d4f068] px-4 py-3.5 text-sm font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] disabled:opacity-50"
              >
                <svg
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2.2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 6L9 17l-5-5" />
                </svg>
                <span>알고 있어요</span>
              </button>
            </div>
          )}
          {saveError && (
            <p className="mt-3 text-center text-xs font-semibold text-red-600">
              {saveError}
            </p>
          )}
        </div>
      </article>

      {/* 하단 이전 단어 & 단축키 안내 */}
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex <= 0}
          className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#161726] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] disabled:cursor-not-allowed disabled:opacity-40"
        >
          ← 이전 단어
        </button>

        <p className="text-center text-xs text-slate-400">
          Space/Enter: 뜻 확인 · ←: 다시 볼래요 · →: 알고 있어요
        </p>
      </div>
    </div>
  );
}
