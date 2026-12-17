import Link from "next/link";
import { connection } from "next/server";
import { HistoryFilters } from "@/components/history/HistoryFilters";
import {
  getHistoryDashboard,
  HistoryStatusFilter,
  HistoryTypeFilter,
  resolveDateRange,
} from "@/lib/history-data";

export const instant = false;

function formatSeoulDateTime(iso: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{
    range?: string;
    start?: string;
    end?: string;
    type?: string;
    day?: string;
    status?: string;
    page?: string;
  }>;
}) {
  await connection();
  const sp = await searchParams;
  const resolvedRange = resolveDateRange(sp.range, sp.start, sp.end);
  const typeFilter: HistoryTypeFilter =
    sp.type === "study" || sp.type === "review" || sp.type === "test"
      ? sp.type
      : "all";
  const dayFilter = sp.day || "all";
  const statusFilter: HistoryStatusFilter =
    sp.status === "in_progress" || sp.status === "completed"
      ? sp.status
      : "all";
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 10;

  if (resolvedRange.invalidRange) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10">
        <header>
          <h1 className="text-2xl font-bold text-[#161726]">학습 기록</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            단어 학습부터 복습과 테스트까지, 나의 학습 과정을 확인해보세요.
          </p>
        </header>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
          <p className="text-sm font-semibold text-amber-900">
            시작일이 종료일보다 늦을 수 없어요.
          </p>
          <Link
            href="/history"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2 text-xs font-bold text-white"
          >
            기본 기간으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  const result = await getHistoryDashboard({
    range: resolvedRange,
    typeFilter,
    dayFilter,
    statusFilter,
    page,
    pageSize,
  });

  if (result.status === "unauthenticated") {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">학습 기록</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          단어 학습부터 복습과 테스트까지, 나의 학습 과정을 확인해보세요.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            로그인 후 학습 기록을 확인할 수 있어요.
          </p>
        </div>
      </div>
    );
  }

  if (result.status === "error" || !result.data) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-10">
        <h1 className="text-2xl font-bold text-[#161726]">학습 기록</h1>
        <div className="mt-6 rounded-2xl border border-red-200 bg-white p-6 text-center">
          <p className="text-base font-semibold text-[#161726]">
            학습 기록을 불러오지 못했어요.
          </p>
          <Link
            href="/history"
            className="mt-4 inline-flex rounded-full bg-[#161726] px-5 py-2.5 text-xs font-bold text-white"
          >
            다시 시도
          </Link>
        </div>
      </div>
    );
  }

  const d = result.data;
  const totalPages = Math.max(1, Math.ceil(d.totalFilteredCount / pageSize));
  const maxWords = Math.max(
    ...d.dailyActivity.map((p) => p.studyWords + p.reviewWords),
    10
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
      <header>
        <h1 className="text-2xl font-bold text-[#161726]">학습 기록</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          단어 학습부터 복습과 테스트까지, 나의 학습 과정을 확인해보세요.
        </p>
      </header>

      <HistoryFilters
        range={resolvedRange.range}
        startKey={resolvedRange.startKey}
        endKey={resolvedRange.endKey}
        typeFilter={typeFilter}
        dayFilter={dayFilter}
        statusFilter={statusFilter}
        availableDays={d.availableDays}
      />

      {/* 요약 카드 4개 */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">학습한 단어</p>
          <p className="mt-2 text-2xl font-bold text-[#161726]">
            {d.studyWordCount}개
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            일반 학습 고유 단어 수
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">복습한 단어</p>
          <p className="mt-2 text-2xl font-bold text-[#161726]">
            {d.reviewWordCount}개
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            복습 고유 단어 수
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">완료한 테스트</p>
          <p className="mt-2 text-2xl font-bold text-[#161726]">
            {d.completedTestCount}회
          </p>
          <p className="mt-1 text-[11px] text-slate-400">제출 완료 기준</p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold text-slate-500">테스트 정답률</p>
          <p className="mt-2 text-2xl font-bold text-[#161726]">
            {d.testAccuracy !== null ? `${d.testAccuracy}%` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            정답 합계 / 전체 문항 합계
          </p>
        </div>
      </section>

      {/* 일별 활동 그래프 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5">
        <h2 className="text-base font-bold text-[#161726]">일별 활동</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          학습·복습 단어 수와 제출 완료 테스트 횟수
        </p>
        <div className="mt-4 flex items-end gap-2 overflow-x-auto pb-2">
          {d.dailyActivity.map((pt) => {
            const totalW = pt.studyWords + pt.reviewWords;
            const h = Math.round((totalW / maxWords) * 100);
            return (
              <div
                key={pt.dateKey}
                className="flex min-w-10 flex-1 flex-col items-center gap-1.5"
              >
                <span className="text-[11px] font-semibold text-slate-600">
                  {totalW}
                </span>
                <div className="flex h-24 w-6 items-end rounded-full bg-slate-100 p-0.5">
                  <div
                    className="w-full rounded-full bg-[#d4f068]"
                    style={{ height: `${totalW > 0 ? Math.max(h, 10) : 0}%` }}
                    title={`${pt.dateKey}: 학습 ${pt.studyWords}, 복습 ${pt.reviewWords}, 테스트 ${pt.tests}회`}
                  />
                </div>
                <span className="text-[10px] text-slate-500">{pt.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* 통합 기록 목록 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#161726]">
            통합 기록 ({d.totalFilteredCount}건)
          </h2>
        </div>

        {d.items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-[#161726]">
              해당 조건의 기록이 없어요.
            </p>
            <Link
              href="/history"
              className="mt-4 inline-flex rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-[#161726]"
            >
              필터 초기화
            </Link>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {d.items.map((item) => (
              <li key={`${item.kind}-${item.id}`}>
                <Link
                  href={item.detailHref}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 transition-colors hover:border-[#161726]/30 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#f5f6fa] px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                        {item.kind === "study"
                          ? "단어 학습"
                          : item.kind === "review"
                            ? "복습"
                            : "테스트"}
                      </span>
                      <span className="text-sm font-bold text-[#161726]">
                        {item.dayLabel}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.status === "completed"
                            ? "bg-[#161726] text-white"
                            : "bg-[#eaf7b2] text-[#161726]"
                        }`}
                      >
                        {item.status === "completed" ? "완료" : "진행 중"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">
                      {formatSeoulDateTime(item.activityAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-sm font-bold text-[#161726]">
                      {item.summaryPrimary}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.summarySecondary}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3">
            <span className="text-xs text-slate-500">
              {page} / {totalPages} 페이지
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link
                  href={`/history?range=${resolvedRange.range}&type=${typeFilter}&day=${encodeURIComponent(dayFilter)}&status=${statusFilter}&page=${page - 1}`}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#161726]"
                >
                  이전
                </Link>
              )}
              {page < totalPages && (
                <Link
                  href={`/history?range=${resolvedRange.range}&type=${typeFilter}&day=${encodeURIComponent(dayFilter)}&status=${statusFilter}&page=${page + 1}`}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#161726]"
                >
                  다음
                </Link>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
