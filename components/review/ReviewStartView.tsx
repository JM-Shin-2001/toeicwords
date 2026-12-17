"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { StudySession } from "@/components/study/StudySession";
import { createClient } from "@/lib/supabase/client";
import { ActiveReviewSession } from "@/lib/user-data";
import { WordItem } from "@/lib/word-queries";

function extractDayNumber(rawDay: string): number {
  const match = rawDay.match(/\d+/);
  return match ? Number.parseInt(match[0], 10) : Number.MAX_SAFE_INTEGER;
}

function formatDayLabel(rawDay: string): string {
  const num = extractDayNumber(rawDay);
  if (!Number.isFinite(num) || num === Number.MAX_SAFE_INTEGER) {
    return rawDay.toUpperCase();
  }
  return `DAY ${String(num).padStart(2, "0")}`;
}

interface ReviewStartViewProps {
  reviewWords: WordItem[];
  inProgressReview: ActiveReviewSession | null;
}

export function ReviewStartView({
  reviewWords,
  inProgressReview,
}: ReviewStartViewProps) {
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [activeSession, setActiveSession] =
    useState<ActiveReviewSession | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const dayOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of reviewWords) {
      counts.set(w.day, (counts.get(w.day) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([rawDay, count]) => ({
        rawDay,
        label: formatDayLabel(rawDay),
        count,
      }))
      .sort((a, b) => extractDayNumber(a.rawDay) - extractDayNumber(b.rawDay));
  }, [reviewWords]);

  const filteredWords = useMemo(() => {
    if (selectedDay === "all") {
      return reviewWords;
    }
    return reviewWords.filter((w) => w.day === selectedDay);
  }, [reviewWords, selectedDay]);

  const handleStartNewReview = async () => {
    if (!user || filteredWords.length === 0 || isStarting) {
      return;
    }
    setIsStarting(true);
    setStartError(null);

    const wordIds = filteredWords.map((w) => w.id);
    const { data, error } = await supabase
      .from("study_sessions")
      .insert({
        user_id: user.id,
        day: selectedDay,
        session_type: "review",
        word_ids: wordIds,
        current_index: 0,
        status: "in_progress",
      })
      .select(
        "id, day, session_type, word_ids, current_index, status, version, started_at, last_activity_at, completed_at"
      )
      .single();

    setIsStarting(false);

    if (error || !data) {
      setStartError("복습 회차를 시작하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    setActiveSession({
      session: data,
      words: filteredWords,
      evaluations: {},
    });
  };

  if (activeSession) {
    return (
      <StudySession
        key={activeSession.session.id}
        dayLabel={
          activeSession.session.day === "all"
            ? "전체 복습"
            : formatDayLabel(activeSession.session.day)
        }
        initialWords={activeSession.words}
        sessionId={activeSession.session.id}
        initialIndex={activeSession.session.current_index}
        initialVersion={activeSession.session.version}
        initialEvaluations={activeSession.evaluations}
        isReviewMode
        onBackToList={() => setActiveSession(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">
            전체 복습 대상 단어
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#161726]">
            {reviewWords.length}개
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">
            선택한 조건의 복습 대상
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#161726]">
            {filteredWords.length}개
          </p>
        </div>
      </div>

      {/* DAY 필터 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <p className="text-xs font-semibold text-slate-500">DAY 필터</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedDay("all")}
            className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
              selectedDay === "all"
                ? "bg-[#d4f068] text-[#161726]"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            전체 DAY ({reviewWords.length})
          </button>
          {dayOptions.map((d) => (
            <button
              key={d.rawDay}
              type="button"
              onClick={() => setSelectedDay(d.rawDay)}
              className={`rounded-full px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedDay === d.rawDay
                  ? "bg-[#d4f068] text-[#161726]"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {d.label} ({d.count})
            </button>
          ))}
        </div>

        {startError && (
          <p className="mt-3 text-xs font-semibold text-red-600">
            {startError}
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center gap-3">
          {inProgressReview && inProgressReview.words.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveSession(inProgressReview)}
              className="inline-flex items-center justify-center rounded-full bg-[#161726] px-6 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
            >
              이어서 복습하기 →
            </button>
          )}
          <button
            type="button"
            disabled={filteredWords.length === 0 || isStarting}
            onClick={() => void handleStartNewReview()}
            className="inline-flex items-center justify-center rounded-full bg-[#d4f068] px-6 py-3 text-sm font-bold text-[#161726] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isStarting ? "준비 중..." : "복습 시작하기 →"}
          </button>
        </div>
      </div>
    </div>
  );
}
