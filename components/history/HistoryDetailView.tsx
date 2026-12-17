"use client";

import Link from "next/link";
import { useState } from "react";
import { StudySessionDetail } from "@/lib/history-data";

export function HistoryDetailView({ detail }: { detail: StudySessionDetail }) {
  const [filter, setFilter] = useState<"all" | "known" | "review" | "unrated">(
    "all"
  );

  const knownCount = detail.words.filter((w) => w.evaluation === "known").length;
  const reviewCount = detail.words.filter(
    (w) => w.evaluation === "review"
  ).length;
  const evaluatedCount = knownCount + reviewCount;

  const filtered =
    filter === "all"
      ? detail.words
      : detail.words.filter((w) => w.evaluation === filter);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-[#eaf7b2] px-3 py-1 text-xs font-bold text-[#161726]">
              {detail.dayLabel}
            </span>
            <span className="rounded-full bg-[#f5f6fa] px-3 py-1 text-xs font-semibold text-slate-600">
              {detail.sessionType === "review" ? "복습" : "단어 학습"}
            </span>
            <span className="rounded-full bg-[#161726] px-3 py-1 text-xs font-semibold text-white">
              {detail.status === "completed" ? "완료" : "진행 중"}
            </span>
          </div>

          <Link
            href="/history"
            className="text-xs font-semibold text-slate-500 hover:text-[#161726] hover:underline"
          >
            목록으로 돌아가기
          </Link>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl bg-[#f5f6fa] p-4">
            <p className="text-xs text-slate-500">평가 완료</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {evaluatedCount} / {detail.words.length}
            </p>
          </div>
          <div className="rounded-2xl bg-[#eaf7b2]/60 p-4">
            <p className="text-xs text-slate-600">알고 있어요</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {knownCount}개
            </p>
          </div>
          <div className="rounded-2xl bg-[#fde6dc]/70 p-4">
            <p className="text-xs text-slate-600">다시 볼래요</p>
            <p className="mt-1 text-lg font-bold text-[#161726]">
              {reviewCount}개
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "전체"],
            ["known", "알고 있어요"],
            ["review", "다시 볼래요"],
            ["unrated", "미평가"],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => setFilter(val)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
              filter === val
                ? "bg-[#161726] text-white"
                : "border border-slate-200 bg-white text-slate-600"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 bg-white">
        {filtered.map((w) => (
          <li
            key={w.id}
            className="flex flex-col justify-between gap-2 px-5 py-3.5 sm:flex-row sm:items-center"
          >
            <div>
              <p className="text-sm font-bold text-[#161726]">{w.word}</p>
              <p className="text-xs text-slate-500">{w.meaning}</p>
            </div>
            <span
              className={`self-start rounded-full px-2.5 py-0.5 text-xs font-semibold sm:self-auto ${
                w.evaluation === "known"
                  ? "bg-[#eaf7b2] text-[#161726]"
                  : w.evaluation === "review"
                    ? "bg-[#fde6dc] text-[#161726]"
                    : "bg-slate-100 text-slate-500"
              }`}
            >
              {w.evaluation === "known"
                ? "알고 있어요"
                : w.evaluation === "review"
                  ? "다시 볼래요"
                  : "미평가"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
