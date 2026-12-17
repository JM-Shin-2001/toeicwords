import { WeeklyStudyDay } from "@/lib/home-data";

export function WeeklyChartCard({ days }: { days: WeeklyStudyDay[] }) {
  const totalWords = days.reduce((sum, d) => sum + d.words, 0);
  const maxWords = Math.max(...days.map((d) => d.words), 20);

  return (
    <section
      aria-labelledby="weekly-study-heading"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="weekly-study-heading"
            className="text-lg font-bold text-[#161726]"
          >
            이번 주 학습
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            일별 학습 단어 수 (중복 제외 기준)
          </p>
        </div>
        <div className="rounded-xl bg-[#f5f6fa] px-3.5 py-2 text-right">
          <span className="text-xs text-slate-500">이번 주 누적</span>
          <p className="text-base font-bold text-[#161726]">{totalWords}단어</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-7 items-end gap-2 sm:gap-4">
        {days.map((item) => {
          const heightPercent =
            maxWords > 0 ? Math.round((item.words / maxWords) * 100) : 0;

          return (
            <div key={item.day} className="flex flex-col items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">
                {item.words}
              </span>
              <div className="flex h-28 w-full max-w-9 items-end justify-center rounded-full bg-slate-100 p-1">
                <div
                  className={`w-full rounded-full transition-all ${
                    item.isToday ? "bg-[#d4f068]" : "bg-[#161726]"
                  }`}
                  style={{
                    height: `${item.words > 0 ? Math.max(heightPercent, 10) : 0}%`,
                  }}
                  aria-label={`${item.day}요일 ${item.words}단어`}
                />
              </div>
              <span
                className={`text-xs font-semibold ${
                  item.isToday
                    ? "rounded-full bg-[#161726] px-2 py-0.5 text-white"
                    : "text-slate-500"
                }`}
              >
                {item.day}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
