import Link from "next/link";
import { connection } from "next/server";
import { MyWordsBrowser } from "@/components/my-words/MyWordsBrowser";
import { getUserSavedWordIds } from "@/lib/user-data";
import { getAllWords, getDaySummaries, getWordsByDay } from "@/lib/word-queries";

export const instant = false;

export default async function MyWordsPage({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  await connection();
  const { day: requestedDay } = await searchParams;
  const dayResult = await getDaySummaries();

  if (dayResult.status === "unauthenticated") {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">내 단어장</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          DAY별로 단어와 뜻을 한눈에 확인해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 내 단어장을 이용할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  if (dayResult.status === "error") {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">내 단어장</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          DAY별로 단어와 뜻을 한눈에 확인해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            단어를 불러오지 못했어요.
          </p>
          <Link
            href="/my-words"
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
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">내 단어장</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          DAY별로 단어와 뜻을 한눈에 확인해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            등록된 단어가 없어요.
          </p>
        </div>
      </div>
    );
  }

  const isAllSelected = requestedDay === "all";
  const isInvalidDay =
    Boolean(requestedDay) &&
    !isAllSelected &&
    !days.some((d) => d.rawDay === requestedDay);
  const selectedDayObj =
    days.find((d) => d.rawDay === requestedDay) ?? days[0];

  const activeDay = isAllSelected ? "all" : selectedDayObj.rawDay;
  const activeDayLabel = isAllSelected ? "전체" : selectedDayObj.label;

  const [wordsResult, savedResult] = await Promise.all([
    isAllSelected ? getAllWords() : getWordsByDay(selectedDayObj.rawDay),
    getUserSavedWordIds(),
  ]);
  const totalWords = days.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <header className="space-y-3">
        <div>
          <h1 className="text-2xl font-bold text-[#161726]">내 단어장</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            DAY별로 단어와 뜻을 한눈에 확인해보세요.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[#161726]">
            전체 DAY {days.length}개
          </span>
          <span className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-[#161726]">
            전체 단어 {totalWords.toLocaleString()}개
          </span>
          <span className="rounded-full bg-[#eaf7b2] px-3.5 py-1.5 text-[#161726]">
            선택: {activeDayLabel}
          </span>
        </div>

        {isInvalidDay && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <span>
              요청하신 DAY({requestedDay})를 찾을 수 없어 {selectedDayObj.label}
              을 표시합니다.
            </span>
            <Link
              href={`/my-words?day=${encodeURIComponent(selectedDayObj.rawDay)}`}
              className="font-bold underline underline-offset-2"
            >
              {selectedDayObj.label}로 이동
            </Link>
          </div>
        )}
      </header>

      <MyWordsBrowser
        key={activeDay}
        days={days}
        totalWords={totalWords}
        selectedDay={activeDay}
        selectedDayLabel={activeDayLabel}
        words={wordsResult.data}
        wordsError={wordsResult.status === "error"}
        initialSavedIds={savedResult.data}
        isAuthenticated={savedResult.status === "ok"}
      />
    </div>
  );
}
