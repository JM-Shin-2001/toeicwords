"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { PlayableTestQuestion, TestSessionRow } from "@/lib/test-data";

interface TestRunnerProps {
  session: TestSessionRow;
  dayLabel: string;
  initialQuestions: PlayableTestQuestion[];
}

export function TestRunner({
  session,
  dayLabel,
  initialQuestions,
}: TestRunnerProps) {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const [questions, setQuestions] =
    useState<PlayableTestQuestion[]>(initialQuestions);
  const [currentIndex, setCurrentIndex] = useState(
    Math.min(
      Math.max(0, session.current_index),
      Math.max(0, initialQuestions.length - 1)
    )
  );
  const [version, setVersion] = useState(session.version);
  const [saveState, setSaveState] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const totalCount = questions.length;
  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => q.selected_option_id).length;
  const unansweredCount = totalCount - answeredCount;
  const progressPercent =
    totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  const handleSelectOption = useCallback(
    async (optionId: string) => {
      if (!currentQuestion || isSubmitting) return;

      setQuestions((prev) =>
        prev.map((q, idx) =>
          idx === currentIndex ? { ...q, selected_option_id: optionId } : q
        )
      );
      setSaveState("saving");

      const { data: newVersion, error } = await supabase.rpc(
        "save_test_answer",
        {
          p_session_id: session.id,
          p_question_id: currentQuestion.id,
          p_selected_option_id: optionId,
          p_next_index: currentIndex,
          p_expected_version: version,
        }
      );

      if (error) {
        setSaveState("error");
        return;
      }

      if (typeof newVersion === "number") {
        setVersion(newVersion);
      } else {
        setVersion((v) => v + 1);
      }
      setSaveState("saved");
    },
    [currentQuestion, currentIndex, isSubmitting, session.id, supabase, version]
  );

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setSubmitError(null);

    const { error } = await supabase.rpc("submit_test_session", {
      p_session_id: session.id,
      p_expected_version: version,
    });

    if (error) {
      setIsSubmitting(false);
      setSubmitError("제출하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    router.push(`/test/${session.id}/result`);
    router.refresh();
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;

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

      if (
        showSubmitModal ||
        document.querySelector('[role="dialog"][aria-modal="true"]')
      ) {
        return;
      }

      if (["1", "2", "3", "4"].includes(event.key)) {
        const optIdx = Number(event.key) - 1;
        const opt = currentQuestion?.options[optIdx];
        if (opt) {
          event.preventDefault();
          void handleSelectOption(opt.id);
        }
      } else if (event.key === "ArrowLeft") {
        if (currentIndex > 0) {
          event.preventDefault();
          setCurrentIndex((i) => i - 1);
        }
      } else if (event.key === "ArrowRight") {
        if (currentIndex < totalCount - 1) {
          event.preventDefault();
          setCurrentIndex((i) => i + 1);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    currentIndex,
    currentQuestion,
    handleSelectOption,
    showSubmitModal,
    totalCount,
  ]);

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5">
      {/* 상단 상태 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="rounded-full bg-[#eaf7b2] px-3 py-1 text-xs font-bold text-[#161726]">
              {dayLabel}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              {currentIndex + 1} / {totalCount} 문제
            </span>
            <span className="text-xs text-slate-500">
              · 답변 {answeredCount} / {totalCount}
            </span>
          </div>

          <span className="text-xs font-semibold text-slate-500">
            {saveState === "saving"
              ? "저장 중..."
              : saveState === "saved"
                ? "저장 완료"
                : saveState === "error"
                  ? "저장 실패 (다시 선택해 주세요)"
                  : ""}
          </span>
        </div>

        <div
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="테스트 답변 진행률"
        >
          <div
            className="h-full rounded-full bg-[#d4f068] transition-all"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* 문항 번호 네비게이터 */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = Boolean(q.selected_option_id);
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                className={`h-7 min-w-7 rounded-lg px-2 text-xs font-bold transition-colors ${
                  isCurrent
                    ? "bg-[#161726] text-white"
                    : isAnswered
                      ? "bg-[#d4f068] text-[#161726]"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      {/* 문제 카드 */}
      <article className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-xs font-bold text-slate-400">
          문제 {currentIndex + 1}
        </p>
        <p className="mt-4 break-words text-center text-3xl font-extrabold tracking-tight text-[#161726] sm:text-4xl">
          {currentQuestion.word}
        </p>

        <div className="mt-8 grid grid-cols-1 gap-3">
          {currentQuestion.options.map((opt, idx) => {
            const selected = currentQuestion.selected_option_id === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => void handleSelectOption(opt.id)}
                className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726] ${
                  selected
                    ? "border-[#161726] bg-[#eaf7b2]/60 font-bold text-[#161726]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    selected
                      ? "bg-[#161726] text-[#d4f068]"
                      : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {idx + 1}
                </span>
                <span className="break-words text-sm sm:text-base">
                  {opt.meaning}
                </span>
              </button>
            );
          })}
        </div>
      </article>

      {/* 하단 이동 버튼 */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={currentIndex <= 0}
          onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
          className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-[#161726] hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:text-sm"
        >
          ← 이전 문제
        </button>

        {currentIndex < totalCount - 1 ? (
          <button
            type="button"
            onClick={() =>
              setCurrentIndex((i) => Math.min(totalCount - 1, i + 1))
            }
            className="rounded-full bg-[#d4f068] px-5 py-2.5 text-xs font-bold text-[#161726] hover:opacity-90 sm:text-sm"
          >
            다음 문제 →
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowSubmitModal(true)}
            className="rounded-full bg-[#161726] px-6 py-2.5 text-xs font-bold text-white hover:opacity-90 sm:text-sm"
          >
            제출하기
          </button>
        )}
      </div>

      <p className="text-center text-xs text-slate-400">
        1~4 숫자키: 보기 선택 · ← → 방향키: 문제 이동
      </p>

      {/* 제출 확인 모달 */}
      {showSubmitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setShowSubmitModal(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl">
            <h2
              id="submit-modal-title"
              className="text-lg font-bold text-[#161726]"
            >
              테스트를 제출할까요?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              전체 {totalCount}문제 중 {answeredCount}문제에 답변했습니다.
              {unansweredCount > 0 && (
                <span className="mt-1 block font-semibold text-amber-700">
                  미응답 {unansweredCount}문제는 오답으로 처리됩니다.
                </span>
              )}
            </p>

            {submitError && (
              <p className="mt-2 text-xs font-semibold text-red-600">
                {submitError}
              </p>
            )}

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowSubmitModal(false)}
                className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
              >
                계속 풀기
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => void handleSubmit()}
                className="rounded-full bg-[#161726] px-5 py-2 text-xs font-bold text-white disabled:opacity-50"
              >
                {isSubmitting ? "채점 중..." : "제출 확정"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
