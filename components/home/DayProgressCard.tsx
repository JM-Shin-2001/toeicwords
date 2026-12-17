import Link from "next/link";
import { DayStudyItem, DayStudyStatus } from "@/lib/home-data";

const STATUS_BADGE_STYLES: Record<DayStudyStatus, string> = {
  "학습 전": "bg-slate-100 text-slate-600",
  "학습 중": "bg-[#eaf7b2] text-[#161726]",
  "학습 완료": "bg-[#161726] text-white",
};

export function DayProgressCard({ item }: { item: DayStudyItem }) {
  const percent =
    item.totalWords > 0
      ? Math.min(100, Math.round((item.completedWords / item.totalWords) * 100))
      : 0;

  return (
    <Link
      href={item.href}
      className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 transition-colors hover:border-[#161726]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-bold text-[#161726]">
          {item.dayLabel}
        </span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_BADGE_STYLES[item.status]}`}
        >
          {item.status}
        </span>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            {item.totalWords}개 중 {item.completedWords}개
          </span>
          <span className="font-semibold text-[#161726]">{percent}%</span>
        </div>
        <div
          className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100"
          role="progressbar"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${item.dayLabel} 학습 진행률`}
        >
          <div
            className="h-full rounded-full bg-[#d4f068] transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </Link>
  );
}
