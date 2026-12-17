"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { startTestSessionAction } from "@/app/test/actions";
import { DayTestStats, TestSessionRow } from "@/lib/test-data";
import { DaySummary } from "@/lib/word-queries";

interface TestStartViewProps {
  days: DaySummary[];
  dayStats: Record<string, DayTestStats>;
  inProgressSession: TestSessionRow | null;
}

export function TestStartView({
  days,
  dayStats,
  inProgressSession,
}: TestStartViewProps) {
  const router = useRouter();
  const [selectedDay, setSelectedDay] = useState<string>(
    days[0]?.rawDay ?? ""
  );
  const [questionOption, setQuestionOption] = useState<"10" | "20" | "all">(
    "10"
  );
  const [isStarting, setIsStarting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedDayObj = days.find((d) => d.rawDay === selectedDay) ?? days[0];
  const maxCount = selectedDayObj?.count ?? 0;
  const requestedCount =
    questionOption === "all"
      ? maxCount
      : Math.min(Number(questionOption), maxCount);

  const handleStart = async () => {
    if (!selectedDayObj || requestedCount <= 0 || isStarting) {
      return;
    }
    setIsStarting(true);
    setErrorMsg(null);

    const res = await startTestSessionAction(
      selectedDayObj.rawDay,
      questionOption === "all" ? 0 : Number(questionOption)
    );

    if (res.error || !res.sessionId) {
      setIsStarting(false);
      setErrorMsg(res.error ?? "테스트를 시작하지 못했어요.");
      return;
    }

    router.push(`/test/${res.sessionId}`);
  };

  return (
    <div className="space-y-6">
      {inProgressSession && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#161726]/20 bg-[#eaf7b2]/60 p-4 sm:p-5">
          <div>
            <p className="text-sm font-bold text-[#161726]">
              진행 중인 테스트가 있어요
            </p>
            <p className="text-xs text-slate-700">
              {inProgressSession.question_count}문제 중{" "}
              {inProgressSession.current_index + 1}번 문제에서 멈춰 있습니다.
            </p>
          </div>
          <Link
            href={`/test/${inProgressSession.id}`}
            className="inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-bold text-white hover:opacity-90"
          >
            이어서 응시하기 →
          </Link>
        </div>
      )}

      {/* 문항 수 설정 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-bold text-[#161726]">문항 수 선택</p>
            <p className="text-xs text-slate-500">
              선택한 DAY: {selectedDayObj?.label} · 출제 예정 {requestedCount}
              문제
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {(["10", "20", "all"] as const).map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setQuestionOption(opt)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                  questionOption === opt
                    ? "bg-[#d4f068] text-[#161726]"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {opt === "all" ? "전체" : `${opt}문제`}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <p className="mt-3 text-xs font-semibold text-red-600">{errorMsg}</p>
        )}

        <div className="mt-5">
          <button
            type="button"
            disabled={requestedCount <= 0 || isStarting}
            onClick={() => void handleStart()}
            className="inline-flex items-center justify-center rounded-full bg-[#161726] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isStarting ? "문항 생성 중..." : "테스트 시작 →"}
          </button>
        </div>
      </div>

      {/* DAY 카드 목록 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {days.map((d) => {
          const stats = dayStats[d.rawDay];
          const active = d.rawDay === selectedDay;
          return (
            <button
              key={d.rawDay}
              type="button"
              onClick={() => setSelectedDay(d.rawDay)}
              className={`flex flex-col justify-between rounded-2xl border p-5 text-left transition-colors ${
                active
                  ? "border-[#161726] bg-[#eaf7b2]/35"
                  : "border-slate-200/80 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-lg font-bold text-[#161726]">
                  {d.label}
                </span>
                <span className="rounded-full bg-[#f5f6fa] px-3 py-1 text-xs font-semibold text-slate-600">
                  {d.count}개 단어
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                {stats
                  ? `최근 점수 ${stats.recentScore ?? 0}점 · 응시 ${stats.attemptCount}회`
                  : "아직 응시한 기록이 없어요."}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
