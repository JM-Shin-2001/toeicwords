import React from "react";

interface SummaryCardProps {
  title: string;
  value: string;
  subText?: string;
  icon: React.ReactNode;
  accent?: "lime" | "peach" | "indigo" | "slate";
}

const ACCENT_STYLES: Record<NonNullable<SummaryCardProps["accent"]>, string> = {
  lime: "bg-[#eaf7b2] text-[#161726]",
  peach: "bg-[#fde6dc] text-[#161726]",
  indigo: "bg-[#e7e8f6] text-[#161726]",
  slate: "bg-slate-100 text-[#161726]",
};

export function SummaryCard({
  title,
  value,
  subText,
  icon,
  accent = "slate",
}: SummaryCardProps) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(22,23,38,0.03)] sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold text-slate-500 sm:text-sm">{title}</p>
        <span
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ACCENT_STYLES[accent]}`}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div className="mt-3">
        <p className="text-xl font-bold tracking-tight text-[#161726] sm:text-2xl">
          {value}
        </p>
        {subText && (
          <p className="mt-1 text-xs text-slate-500">{subText}</p>
        )}
      </div>
    </div>
  );
}
