export interface EvaluationRecord {
  wordId: number;
  createdAt: string;
}

export interface WeeklyStudyPoint {
  day: string;
  dateKey: string;
  words: number;
  isToday: boolean;
}

const SEOUL_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function toSeoulDateKey(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return SEOUL_DATE_FORMATTER.format(date);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + days));
  return utc.toISOString().slice(0, 10);
}

export function getSeoulWeekDateKeys(todayKey: string): string[] {
  const [y, m, d] = todayKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = utc.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mondayKey = addDaysToDateKey(todayKey, diffToMonday);
  return Array.from({ length: 7 }, (_, i) => addDaysToDateKey(mondayKey, i));
}

export function clampGoalPercent(completed: number, target: number): number {
  if (target <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((completed / target) * 100));
}

export function calculateStudyStats(
  records: EvaluationRecord[],
  now: Date = new Date()
): {
  todayKey: string;
  todayCompleted: number;
  streakDays: number;
  weeklyStudy: WeeklyStudyPoint[];
  weeklyTotal: number;
} {
  const todayKey = toSeoulDateKey(now);
  const wordsByDate = new Map<string, Set<number>>();

  for (const rec of records) {
    const key = toSeoulDateKey(rec.createdAt);
    let set = wordsByDate.get(key);
    if (!set) {
      set = new Set<number>();
      wordsByDate.set(key, set);
    }
    set.add(rec.wordId);
  }

  const todayCompleted = wordsByDate.get(todayKey)?.size ?? 0;

  // 연속 학습 일수: 오늘 학습했으면 오늘부터, 아니면 어제부터 역순으로 연속일 계산
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  let cursor = todayCompleted > 0 ? todayKey : yesterdayKey;
  let streakDays = 0;

  while ((wordsByDate.get(cursor)?.size ?? 0) > 0) {
    streakDays += 1;
    cursor = addDaysToDateKey(cursor, -1);
  }

  const weekKeys = getSeoulWeekDateKeys(todayKey);
  const dayLabels = ["월", "화", "수", "목", "금", "토", "일"];
  const weeklyStudy: WeeklyStudyPoint[] = weekKeys.map((dateKey, idx) => ({
    day: dayLabels[idx],
    dateKey,
    words: wordsByDate.get(dateKey)?.size ?? 0,
    isToday: dateKey === todayKey,
  }));

  const weeklyTotal = weeklyStudy.reduce((sum, item) => sum + item.words, 0);

  return {
    todayKey,
    todayCompleted,
    streakDays,
    weeklyStudy,
    weeklyTotal,
  };
}

export function getDailyGoalStatusMessage(
  completed: number,
  target: number
): string {
  if (completed <= 0) {
    return "오늘의 첫 단어를 시작해보세요.";
  }
  if (completed < target) {
    return `목표까지 ${target - completed}단어 남았어요.`;
  }
  if (completed === target) {
    return "오늘의 목표를 달성했어요!";
  }
  return `목표보다 ${completed - target}단어 더 학습했어요!`;
}
