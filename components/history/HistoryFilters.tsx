"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  HistoryRange,
  HistoryStatusFilter,
  HistoryTypeFilter,
} from "@/lib/history-data";

interface HistoryFiltersProps {
  range: HistoryRange;
  startKey: string | null;
  endKey: string | null;
  typeFilter: HistoryTypeFilter;
  dayFilter: string;
  statusFilter: HistoryStatusFilter;
  availableDays: string[];
}

export function HistoryFilters({
  range,
  startKey,
  endKey,
  typeFilter,
  dayFilter,
  statusFilter,
  availableDays,
}: HistoryFiltersProps) {
  const router = useRouter();
  const [customStart, setCustomStart] = useState(startKey ?? "");
  const [customEnd, setCustomEnd] = useState(endKey ?? "");

  const navigateWith = (overrides: Record<string, string>) => {
    const params = new URLSearchParams({
      range,
      type: typeFilter,
      day: dayFilter,
      status: statusFilter,
      page: "1",
    });
    if (range === "custom" && customStart && customEnd) {
      params.set("start", customStart);
      params.set("end", customEnd);
    }
    for (const [k, v] of Object.entries(overrides)) {
      params.set(k, v);
    }
    router.push(`/history?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      {/* 기간 선택 */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["7d", "최근 7일"],
                ["30d", "최근 30일"],
                ["all", "전체"],
                ["custom", "직접 선택"],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => navigateWith({ range: val })}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-colors ${
                  range === val
                    ? "bg-[#d4f068] text-[#161726]"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500">
            {startKey && endKey
              ? `적용 기간: ${startKey} ~ ${endKey} (KST)`
              : "적용 기간: 전체 기간"}
          </span>
        </div>

        {range === "custom" && (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                시작일
              </label>
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-[#161726]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500">
                종료일
              </label>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="mt-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs text-[#161726]"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                navigateWith({
                  range: "custom",
                  start: customStart,
                  end: customEnd,
                })
              }
              className="rounded-full bg-[#161726] px-4 py-2 text-xs font-bold text-white"
            >
              적용
            </button>
          </div>
        )}
      </div>

      {/* 목록 필터 */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4">
        <select
          aria-label="기록 유형 필터"
          value={typeFilter}
          onChange={(e) => navigateWith({ type: e.target.value })}
          className="rounded-xl border border-slate-200 bg-[#f5f6fa] px-3 py-2 text-xs font-semibold text-[#161726]"
        >
          <option value="all">전체 유형</option>
          <option value="study">단어 학습</option>
          <option value="review">복습</option>
          <option value="test">테스트</option>
        </select>

        <select
          aria-label="DAY 필터"
          value={dayFilter}
          onChange={(e) => navigateWith({ day: e.target.value })}
          className="rounded-xl border border-slate-200 bg-[#f5f6fa] px-3 py-2 text-xs font-semibold text-[#161726]"
        >
          <option value="all">전체 DAY</option>
          {availableDays.map((d) => (
            <option key={d} value={d}>
              {d.toUpperCase()}
            </option>
          ))}
        </select>

        <select
          aria-label="진행 상태 필터"
          value={statusFilter}
          onChange={(e) => navigateWith({ status: e.target.value })}
          className="rounded-xl border border-slate-200 bg-[#f5f6fa] px-3 py-2 text-xs font-semibold text-[#161726]"
        >
          <option value="all">전체 상태</option>
          <option value="in_progress">진행 중</option>
          <option value="completed">완료</option>
        </select>
      </div>
    </div>
  );
}
