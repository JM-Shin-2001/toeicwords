"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";
import { GradedTestQuestion, TestSessionRow } from "@/lib/test-data";

interface TestResultViewProps {
  session: TestSessionRow;
  dayLabel: string;
  questions: GradedTestQuestion[];
}

export function TestResultView({
  session,
  dayLabel,
  questions,
}: TestResultViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [filter, setFilter] = useState<"all" | "wrong">("all");
  const [isAddingReview, setIsAddingReview] = useState(false);
  const [reviewAddedMsg, setReviewAddedMsg] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const wrongQuestions = questions.filter((q) => !q.is_correct);
  const unansweredCount = questions.filter((q) => !q.selected_option_id).length;
  const correctCount = session.correct_count ?? 0;
  const wrongCount = session.question_count - correctCount;
  const score = session.score ?? 0;

  const displayed = filter === "wrong" ? wrongQuestions : questions;

  const handleAddWrongToReview = async () => {
    if (!user || wrongQuestions.length === 0 || isAddingReview) return;
    setIsAddingReview(true);
    setReviewError(null);
    setReviewAddedMsg(null);

    const uniqueIds = Array.from(new Set(wrongQuestions.map((q) => q.word_id)));
    const rows = uniqueIds.map((wordId) => ({
      user_id: user.id,
      word_id: wordId,
      latest_evaluation: "review",
      updated_at: new Date().toISOString(),
    }));

    const { error } = await supabase
      .from("user_word_status")
      .upsert(rows, { onConflict: "user_id,word_id" });

    setIsAddingReview(false);

    if (error) {
      setReviewError("복습 목록에 추가하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    setReviewAddedMsg(`오답 ${uniqueIds.length}개를 복습 목록에 추가했습니다.`);
    router.refresh();
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
      {/* 결과 요약 카드 */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#eaf7b2] px-3.5 py-1 text-xs font-bold text-[#161726]">
            {dayLabel}
          </span>
          <span className="text-xs text-slate-500">
            제출일:{" "}
            {session.submitted_at
              ? new Intl.DateTimeFormat("ko-KR", {
                  timeZone: "Asia/Seoul",
                  year: "numeric",
                  month: "2-digit",
                  day: "2-digit",
                  hour: "2-digit",
                  minute: "2-digit",
                }).format(new Date(session.submitted_at))
              : "—"}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-[#161726]">
          테스트 결과: {score}점
        </h1>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl bg-[#f5f6fa] p-4">
            <p className="text-xs text-slate-500">전체 문항</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {session.question_count}개
            </p>
          </div>
          <div className="rounded-2xl bg-[#eaf7b2]/60 p-4">
            <p className="text-xs text-slate-600">정답</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {correctCount}개
            </p>
          </div>
          <div className="rounded-2xl bg-[#fde6dc]/70 p-4">
            <p className="text-xs text-slate-600">오답 (미응답 포함)</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {wrongCount}개
            </p>
          </div>
          <div className="rounded-2xl bg-slate-100 p-4">
            <p className="text-xs text-slate-500">미응답</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {unansweredCount}개
            </p>
          </div>
        </div>

        {reviewAddedMsg && (
          <p className="mt-4 text-xs font-semibold text-emerald-700">
            {reviewAddedMsg}
          </p>
        )}
        {reviewError && (
          <p className="mt-4 text-xs font-semibold text-red-600">
            {reviewError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap gap-2.5">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              disabled={isAddingReview}
              onClick={() => void handleAddWrongToReview()}
              className="rounded-full bg-[#d4f068] px-5 py-2.5 text-xs font-bold text-[#161726] hover:opacity-90 disabled:opacity-50"
            >
              {isAddingReview
                ? "추가 중..."
                : `오답을 복습 목록에 추가 (${wrongQuestions.length}개)`}
            </button>
          )}
          <Link
            href="/test"
            className="rounded-full bg-[#161726] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90"
          >
            테스트 목록으로 돌아가기
          </Link>
        </div>
      </div>

      {/* 문항별 상세 */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#161726]">문항별 결과</h2>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setFilter("all")}
              className={`rounded-lg px-3 py-1.5 ${
                filter === "all"
                  ? "bg-[#161726] text-white"
                  : "text-slate-600"
              }`}
            >
              전체 ({questions.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter("wrong")}
              className={`rounded-lg px-3 py-1.5 ${
                filter === "wrong"
                  ? "bg-[#161726] text-white"
                  : "text-slate-600"
              }`}
            >
              오답만 ({wrongQuestions.length})
            </button>
          </div>
        </div>

        <ul className="space-y-2.5">
          {displayed.map((q) => {
            const selectedOpt = q.options.find(
              (o) => o.id === q.selected_option_id
            );
            const correctOpt = q.options.find(
              (o) => o.id === q.correct_option_id
            );
            return (
              <li
                key={q.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5">
                    <span className="text-xs font-semibold text-slate-400">
                      {q.question_order + 1}번
                    </span>
                    <span className="text-base font-bold text-[#161726]">
                      {q.word}
                    </span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      q.is_correct
                        ? "bg-[#eaf7b2] text-[#161726]"
                        : "bg-[#fde6dc] text-[#161726]"
                    }`}
                  >
                    {q.is_correct ? "정답" : "오답"}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-600">
                  <p>
                    내 답변:{" "}
                    <span className="font-semibold text-[#161726]">
                      {selectedOpt ? selectedOpt.meaning : "답변하지 않음"}
                    </span>
                  </p>
                  {!q.is_correct && (
                    <p>
                      정답:{" "}
                      <span className="font-semibold text-emerald-700">
                        {correctOpt?.meaning}
                      </span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
