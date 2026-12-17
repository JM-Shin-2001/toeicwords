import Link from "next/link";
import { connection } from "next/server";
import { DayProgressCard } from "@/components/home/DayProgressCard";
import { GoalChangeButton } from "@/components/home/GoalChangeButton";
import { SeoulDateBadge } from "@/components/home/SeoulDateBadge";
import { SummaryCard } from "@/components/home/SummaryCard";
import { WeeklyChartCard } from "@/components/home/WeeklyChartCard";
import { DayStudyItem, MOCK_HOME_DATA, QuickActionItem } from "@/lib/home-data";
import { clampGoalPercent, getDailyGoalStatusMessage } from "@/lib/stats";
import { getWeeklyTestAccuracy } from "@/lib/test-data";
import { getUserDashboardSummary } from "@/lib/user-data";
import { formatDayLabel, getDaySummaries } from "@/lib/word-queries";

function QuickActionIcon({ name }: { name: QuickActionItem["icon"] }) {
  const props = {
    className: "h-5 w-5 shrink-0 text-[#161726]",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "bookmark":
      return (
        <svg {...props}>
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
      );
    case "checkSquare":
      return (
        <svg {...props}>
          <rect x="3" y="3" width="18" height="18" rx="2.5" />
          <path d="M8.5 12.5l2.5 2.5 4.5-5" />
        </svg>
      );
    case "barChart":
      return (
        <svg {...props}>
          <path d="M12 20V10" />
          <path d="M18 20V4" />
          <path d="M6 20v-4" />
        </svg>
      );
  }
}

export const instant = false;

export default async function Home() {
  await connection();
  const [dayResult, userSummary, weeklyAccuracy] = await Promise.all([
    getDaySummaries(),
    getUserDashboardSummary(),
    getWeeklyTestAccuracy(),
  ]);

  const isAuthenticated = userSummary.status === "ok" && userSummary.data !== null;
  const u = userSummary.data;

  const todayCompleted = isAuthenticated ? u!.todayCompleted : 0;
  const todayTarget = isAuthenticated ? u!.dailyGoal : 20;
  const reviewCount = isAuthenticated ? u!.reviewCount : 0;
  const streakDays = isAuthenticated ? u!.streakDays : 0;
  const weeklyStudy = isAuthenticated
    ? u!.weeklyStudy
    : MOCK_HOME_DATA.weeklyStudy.map((d) => ({ ...d, words: 0 }));

  const realDays = dayResult.status === "ok" ? dayResult.data : [];
  const totalRealWords = realDays.reduce((sum, d) => sum + d.count, 0);
  const previewDayItems: DayStudyItem[] = realDays.slice(0, 3).map((d) => {
    const isCompleted = isAuthenticated && u!.completedDays.has(d.rawDay);
    const isInProgress = isAuthenticated && u!.inProgressDays.has(d.rawDay);
    return {
      dayLabel: d.label,
      completedWords: isCompleted ? d.count : 0,
      totalWords: d.count,
      status: isCompleted ? "학습 완료" : isInProgress ? "학습 중" : "학습 전",
      href: `/study?day=${encodeURIComponent(d.rawDay)}`,
    };
  });

  const todayPercent = clampGoalPercent(todayCompleted, todayTarget);
  const inProgressSession = isAuthenticated ? u!.inProgressSession : null;
  const studyCtaHref = inProgressSession
    ? `/study?day=${encodeURIComponent(inProgressSession.day)}`
    : "/study";
  const currentDayLabel = inProgressSession
    ? formatDayLabel(inProgressSession.day)
    : "단어 학습";
  const quickActions = MOCK_HOME_DATA.quickActions;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:space-y-8 lg:px-10 lg:py-8">
      {/* 1. 상단 인사 영역 */}
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#161726] sm:text-3xl">
            오늘도 한 걸음, 목표 점수에 가까이!
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            오늘의 단어를 학습하고 복습으로 기억을 굳혀보세요.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {!isAuthenticated && (
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-500">
              로그인 후 개인 기록이 저장됩니다
            </span>
          )}
          <SeoulDateBadge />
        </div>
      </header>

      {/* 2. 학습 현황 요약 카드 (모바일 2열, 데스크톱 4열) */}
      <section aria-label="학습 현황 요약" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <SummaryCard
          title="오늘 학습"
          value={`${todayCompleted} / ${todayTarget} 단어`}
          subText={`목표 대비 ${todayPercent}% 달성`}
          accent="lime"
          icon={
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
            </svg>
          }
        />
        <SummaryCard
          title="복습할 단어"
          value={`${reviewCount}개`}
          subText="복습 대기 중"
          accent="peach"
          icon={
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
              <path d="M21 3v5h-5" />
              <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
              <path d="M3 21v-5h5" />
            </svg>
          }
        />
        <SummaryCard
          title="연속 학습"
          value={`${streakDays}일`}
          subText="꾸준한 학습 유지"
          accent="indigo"
          icon={
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2c1 4 4 6 4 10a4 4 0 1 1-8 0c0-2 1-3.5 2-5 0 2 1 3 2 3 0-3 0-5 0-8z" />
            </svg>
          }
        />
        <SummaryCard
          title="이번 주 정답률"
          value={weeklyAccuracy !== null ? `${weeklyAccuracy}%` : "—"}
          subText="이번 주 제출한 테스트 답변 기준"
          accent="slate"
          icon={
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M9 12l2 2 4-4" />
            </svg>
          }
        />
      </section>

      {/* 3 & 4. 오늘의 단어 학습 + 복습 안내 카드 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
        <section
          aria-labelledby="today-study-heading"
          className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 lg:col-span-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-[#eaf7b2] px-3 py-1 text-xs font-bold text-[#161726]">
                {currentDayLabel}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-500">
                  진행률 {todayPercent}%
                </span>
                {isAuthenticated && <GoalChangeButton currentGoal={todayTarget} />}
              </div>
            </div>
            <h2
              id="today-study-heading"
              className="mt-4 text-xl font-bold text-[#161726]"
            >
              오늘의 단어 학습
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {getDailyGoalStatusMessage(todayCompleted, todayTarget)}
            </p>
          </div>

          <div className="mt-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-[#161726]">
                {todayCompleted} / {todayTarget} 단어 학습 완료
              </span>
              <span className="font-bold text-[#161726]">{todayPercent}%</span>
            </div>
            <div
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={todayPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="오늘의 단어 학습 진행률"
            >
              <div
                className="h-full rounded-full bg-[#d4f068] transition-all"
                style={{ width: `${todayPercent}%` }}
              />
            </div>

            <div className="mt-5">
              <Link
                href={studyCtaHref}
                className="inline-flex items-center justify-center rounded-full bg-[#d4f068] px-6 py-3 text-sm font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
              >
                {inProgressSession ? "이어서 학습하기 →" : "학습 시작하기 →"}
              </Link>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="review-guide-heading"
          className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-[#161726] p-6 text-white lg:col-span-5"
        >
          <div>
            <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#d4f068]">
              복습 추천
            </span>
            <h2
              id="review-guide-heading"
              className="mt-4 text-xl font-bold text-white"
            >
              기억을 굳히는 복습
            </h2>
            <p className="mt-2 text-base font-semibold text-[#d4f068]">
              {reviewCount > 0
                ? `복습할 단어가 ${reviewCount}개 있어요.`
                : "복습을 모두 마쳤어요!"}
            </p>
            <p className="mt-1.5 text-sm text-slate-300">
              헷갈렸던 단어를 다시 확인해보세요.
            </p>
          </div>

          <div className="mt-6">
            <Link
              href="/review"
              className="inline-flex w-full items-center justify-center rounded-full bg-[#d4f068] px-5 py-3 text-sm font-bold text-[#161726] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d4f068] sm:w-auto"
            >
              복습 시작하기 →
            </Link>
          </div>
        </section>
      </div>

      {/* 5. DAY별 단어 학습 목록 */}
      <section aria-labelledby="day-list-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 id="day-list-heading" className="text-lg font-bold text-[#161726]">
              DAY별 단어 학습
            </h2>
            {dayResult.status === "ok" && realDays.length > 0 && (
              <p className="mt-0.5 text-xs text-slate-500">
                전체 {realDays.length}개 DAY · 총 {totalRealWords.toLocaleString()}개 단어
              </p>
            )}
          </div>
          <Link
            href="/study"
            className="text-sm font-semibold text-[#161726] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
          >
            전체 보기
          </Link>
        </div>

        {dayResult.status === "error" ? (
          <div className="rounded-2xl border border-red-200 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              단어를 불러오지 못했어요.
            </p>
            <Link
              href="/"
              className="mt-3 inline-flex rounded-full bg-[#161726] px-4 py-2 text-xs font-semibold text-white"
            >
              다시 시도
            </Link>
          </div>
        ) : previewDayItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              등록된 단어가 없어요.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {previewDayItems.map((item) => (
              <DayProgressCard key={item.dayLabel} item={item} />
            ))}
          </div>
        )}
      </section>

      {/* 6. 이번 주 학습 현황 */}
      <WeeklyChartCard days={weeklyStudy} />

      {/* 7. 빠른 실행 영역 */}
      <section aria-labelledby="quick-actions-heading" className="space-y-4">
        <h2
          id="quick-actions-heading"
          className="text-lg font-bold text-[#161726]"
        >
          빠른 실행
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {quickActions.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex items-center gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-[#161726]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f5f6fa]">
                <QuickActionIcon name={action.icon} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#161726]">
                  {action.title}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {action.description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
