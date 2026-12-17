"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

function getSeoulDateSnapshot(): string {
  return new Intl.DateTimeFormat("ko-KR", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(new Date());
}

export function SeoulDateBadge() {
  const dateText = useSyncExternalStore(
    emptySubscribe,
    getSeoulDateSnapshot,
    () => ""
  );

  return (
    <time
      dateTime={dateText || undefined}
      className="min-h-8 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#161726]"
    >
      {dateText || "오늘 날짜"}
    </time>
  );
}
