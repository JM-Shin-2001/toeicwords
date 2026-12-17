import Link from "next/link";
import { connection } from "next/server";
import { StudySession } from "@/components/study/StudySession";
import { createClient } from "@/lib/supabase/server";
import { getDaySummaries, getWordsByDay } from "@/lib/word-queries";

export const instant = false;

export default async function StudyPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  await connection();
  const { day: requestedDay } = await searchParams;
  const dayResult = await getDaySummaries();

  if (dayResult.status === "unauthenticated") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          단어의 뜻을 떠올리고, 헷갈리는 단어를 다시 익혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 단어를 학습할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  if (dayResult.status === "error") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          단어의 뜻을 떠올리고, 헷갈리는 단어를 다시 익혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            단어를 불러오지 못했어요.
          </p>
          <Link
            href="/study"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white hover:opacity-90"
          >
            다시 시도
          </Link>
        </div>
      </div>
    );
  }

  const days = dayResult.data;

  if (days.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          단어의 뜻을 떠올리고, 헷갈리는 단어를 다시 익혀보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            등록된 단어가 없어요.
          </p>
        </div>
      </div>
    );
  }

  // DAY가 선택되지 않았으면 DAY 선택 화면 표시
  if (!requestedDay) {
    const totalWordCount = days.reduce((sum, d) => sum + d.count, 0);

    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <header>
          <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            단어의 뜻을 떠올리고, 헷갈리는 단어를 다시 익혀보세요.
          </p>
          <p className="mt-2 text-xs font-semibold text-slate-500">
            전체 {days.length}개 DAY · 총 {totalWordCount.toLocaleString()}개 단어
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {days.map((d) => (
            <div
              key={d.rawDay}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-lg font-bold text-[#161726]">
                  {d.label}
                </span>
                <span className="rounded-full bg-[#f5f6fa] px-3 py-1 text-xs font-semibold text-slate-600">
                  {d.count}개 단어
                </span>
              </div>
              <Link
                href={`/study?day=${encodeURIComponent(d.rawDay)}`}
                className="mt-5 inline-flex w-full items-center justify-center rounded-full bg-[#d4f068] px-4 py-2.5 text-xs font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
              >
                학습 시작 →
              </Link>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const selectedDayObj = days.find((d) => d.rawDay === requestedDay);

  if (!selectedDayObj) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <p className="text-base font-semibold text-amber-900">
            요청하신 DAY({requestedDay})를 찾을 수 없어요.
          </p>
          <Link
            href="/study"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white"
          >
            DAY 목록으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const wordsResult = await getWordsByDay(selectedDayObj.rawDay);

  if (wordsResult.status === "error") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            단어를 불러오지 못했어요.
          </p>
          <Link
            href={`/study?day=${encodeURIComponent(selectedDayObj.rawDay)}`}
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white"
          >
            다시 시도
          </Link>
        </div>
      </div>
    );
  }

  if (wordsResult.data.length === 0) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">단어 학습</h1>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            이 DAY에 등록된 단어가 없어요.
          </p>
          <Link
            href="/study"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-semibold text-white"
          >
            DAY 목록으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  // 로그인 사용자의 진행 중 학습 회차 조회 또는 생성
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let sessionId: string | undefined;
  let initialIndex = 0;
  let initialVersion = 1;
  const initialEvaluations: Record<number, "known" | "review"> = {};

  if (user) {
    const { data: existingSession } = await supabase
      .from("study_sessions")
      .select("id, current_index, version")
      .eq("user_id", user.id)
      .eq("day", selectedDayObj.rawDay)
      .eq("session_type", "all")
      .eq("status", "in_progress")
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingSession) {
      sessionId = existingSession.id;
      initialIndex = existingSession.current_index;
      initialVersion = existingSession.version;
      const { data: evalRows } = await supabase
        .from("study_evaluations")
        .select("word_id, evaluation")
        .eq("session_id", existingSession.id)
        .eq("user_id", user.id);
      for (const r of evalRows ?? []) {
        if (r.evaluation === "known" || r.evaluation === "review") {
          initialEvaluations[Number(r.word_id)] = r.evaluation;
        }
      }
    } else {
      await supabase.from("users").upsert(
        { id: user.id, email: user.email ?? null },
        { onConflict: "id" }
      );
      const { data: created } = await supabase
        .from("study_sessions")
        .insert({
          user_id: user.id,
          day: selectedDayObj.rawDay,
          session_type: "all",
          word_ids: wordsResult.data.map((w) => w.id),
          current_index: 0,
          status: "in_progress",
        })
        .select("id, current_index, version")
        .single();
      if (created) {
        sessionId = created.id;
        initialIndex = created.current_index;
        initialVersion = created.version;
      }
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <StudySession
        key={sessionId ?? selectedDayObj.rawDay}
        dayLabel={selectedDayObj.label}
        initialWords={wordsResult.data}
        sessionId={sessionId}
        initialIndex={initialIndex}
        initialVersion={initialVersion}
        initialEvaluations={initialEvaluations}
      />
    </div>
  );
}
