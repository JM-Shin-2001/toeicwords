import { addDaysToDateKey, toSeoulDateKey } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";
import { UserDataStatus } from "@/lib/user-data";
import { formatDayLabel } from "@/lib/word-queries";

export type HistoryRange = "7d" | "30d" | "all" | "custom";
export type HistoryTypeFilter = "all" | "study" | "review" | "test";
export type HistoryStatusFilter = "all" | "in_progress" | "completed";

export interface ResolvedDateRange {
  range: HistoryRange;
  startKey: string | null;
  endKey: string | null;
  invalidRange: boolean;
}

export interface UnifiedHistoryItem {
  id: string;
  kind: "study" | "review" | "test";
  day: string;
  dayLabel: string;
  status: "in_progress" | "completed";
  activityAt: string;
  summaryPrimary: string;
  summarySecondary: string;
  detailHref: string;
}

export interface DailyActivityPoint {
  dateKey: string;
  label: string;
  studyWords: number;
  reviewWords: number;
  tests: number;
}

export interface HistoryDashboardData {
  studyWordCount: number;
  reviewWordCount: number;
  completedTestCount: number;
  testAccuracy: number | null;
  dailyActivity: DailyActivityPoint[];
  availableDays: string[];
  items: UnifiedHistoryItem[];
  totalFilteredCount: number;
}

export function resolveDateRange(
  rangeParam?: string,
  startParam?: string,
  endParam?: string,
  now: Date = new Date()
): ResolvedDateRange {
  const todayKey = toSeoulDateKey(now);
  const range: HistoryRange =
    rangeParam === "30d" || rangeParam === "all" || rangeParam === "custom"
      ? rangeParam
      : "7d";

  if (range === "7d") {
    return {
      range,
      startKey: addDaysToDateKey(todayKey, -6),
      endKey: todayKey,
      invalidRange: false,
    };
  }
  if (range === "30d") {
    return {
      range,
      startKey: addDaysToDateKey(todayKey, -29),
      endKey: todayKey,
      invalidRange: false,
    };
  }
  if (range === "all") {
    return { range, startKey: null, endKey: null, invalidRange: false };
  }

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  const startKey = startParam && dateRegex.test(startParam) ? startParam : todayKey;
  const endKey = endParam && dateRegex.test(endParam) ? endParam : todayKey;
  return {
    range,
    startKey,
    endKey,
    invalidRange: startKey > endKey,
  };
}

function isWithinRange(
  iso: string,
  startKey: string | null,
  endKey: string | null
): boolean {
  const key = toSeoulDateKey(iso);
  if (startKey && key < startKey) return false;
  if (endKey && key > endKey) return false;
  return true;
}

export async function getHistoryDashboard(params: {
  range: ResolvedDateRange;
  typeFilter: HistoryTypeFilter;
  dayFilter: string;
  statusFilter: HistoryStatusFilter;
  page: number;
  pageSize?: number;
}): Promise<{ status: UserDataStatus; data: HistoryDashboardData | null }> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", data: null };
    }

    const [studySessionsRes, evalsRes, testSessionsRes] = await Promise.all([
      supabase
        .from("study_sessions")
        .select(
          "id, day, session_type, word_ids, current_index, status, started_at, last_activity_at, completed_at"
        )
        .eq("user_id", user.id),
      supabase
        .from("study_evaluations")
        .select("session_id, word_id, evaluation, created_at")
        .eq("user_id", user.id),
      supabase
        .from("test_sessions")
        .select(
          "id, day, status, question_count, current_index, correct_count, score, started_at, submitted_at"
        )
        .eq("user_id", user.id),
    ]);

    if (studySessionsRes.error || evalsRes.error || testSessionsRes.error) {
      return { status: "error", data: null };
    }

    const studySessions = studySessionsRes.data ?? [];
    const evals = evalsRes.data ?? [];
    const testSessions = testSessionsRes.data ?? [];

    const sessionTypeMap = new Map<string, "all" | "review">();
    const evalCountsBySession = new Map<
      string,
      { known: number; review: number }
    >();

    for (const s of studySessions) {
      sessionTypeMap.set(
        s.id,
        s.session_type === "review" ? "review" : "all"
      );
    }

    const studyWordSet = new Set<number>();
    const reviewWordSet = new Set<number>();
    const dailyStudyMap = new Map<string, Set<number>>();
    const dailyReviewMap = new Map<string, Set<number>>();

    for (const e of evals) {
      const counts = evalCountsBySession.get(e.session_id) ?? {
        known: 0,
        review: 0,
      };
      if (e.evaluation === "known") counts.known += 1;
      else if (e.evaluation === "review") counts.review += 1;
      evalCountsBySession.set(e.session_id, counts);

      if (!isWithinRange(e.created_at, params.range.startKey, params.range.endKey)) {
        continue;
      }

      const sType = sessionTypeMap.get(e.session_id) ?? "all";
      const dateKey = toSeoulDateKey(e.created_at);
      if (sType === "review") {
        reviewWordSet.add(Number(e.word_id));
        const set = dailyReviewMap.get(dateKey) ?? new Set<number>();
        set.add(Number(e.word_id));
        dailyReviewMap.set(dateKey, set);
      } else {
        studyWordSet.add(Number(e.word_id));
        const set = dailyStudyMap.get(dateKey) ?? new Set<number>();
        set.add(Number(e.word_id));
        dailyStudyMap.set(dateKey, set);
      }
    }

    let completedTestCount = 0;
    let totalTestCorrect = 0;
    let totalTestQuestions = 0;
    const dailyTestMap = new Map<string, number>();

    for (const t of testSessions) {
      if (t.status === "submitted" && t.submitted_at) {
        if (
          isWithinRange(t.submitted_at, params.range.startKey, params.range.endKey)
        ) {
          completedTestCount += 1;
          totalTestCorrect += Number(t.correct_count ?? 0);
          totalTestQuestions += Number(t.question_count ?? 0);
          const dateKey = toSeoulDateKey(t.submitted_at);
          dailyTestMap.set(dateKey, (dailyTestMap.get(dateKey) ?? 0) + 1);
        }
      }
    }

    const testAccuracy =
      totalTestQuestions > 0
        ? Math.round((totalTestCorrect / totalTestQuestions) * 100)
        : null;

    // 일별 활동 그래프 (최근 7일/30일/직접 선택 시 날짜별, 전체 시 최근 14일)
    const activityDates: string[] = [];
    if (params.range.startKey && params.range.endKey) {
      let cur = params.range.startKey;
      while (cur <= params.range.endKey && activityDates.length < 31) {
        activityDates.push(cur);
        cur = addDaysToDateKey(cur, 1);
      }
    } else {
      const todayKey = toSeoulDateKey(new Date());
      for (let i = 13; i >= 0; i -= 1) {
        activityDates.push(addDaysToDateKey(todayKey, -i));
      }
    }

    const dailyActivity: DailyActivityPoint[] = activityDates.map((dk) => ({
      dateKey: dk,
      label: dk.slice(5),
      studyWords: dailyStudyMap.get(dk)?.size ?? 0,
      reviewWords: dailyReviewMap.get(dk)?.size ?? 0,
      tests: dailyTestMap.get(dk) ?? 0,
    }));

    // 통합 기록 목록
    const unified: UnifiedHistoryItem[] = [];
    const daySet = new Set<string>();

    for (const s of studySessions) {
      const activityAt =
        s.status === "completed" && s.completed_at
          ? s.completed_at
          : s.last_activity_at;
      if (!isWithinRange(activityAt, params.range.startKey, params.range.endKey)) {
        continue;
      }
      daySet.add(s.day);
      const c = evalCountsBySession.get(s.id) ?? { known: 0, review: 0 };
      const total = Array.isArray(s.word_ids) ? s.word_ids.length : 0;
      const evaluated = c.known + c.review;
      const kind = s.session_type === "review" ? "review" : "study";

      unified.push({
        id: s.id,
        kind,
        day: s.day,
        dayLabel: s.day === "all" ? "전체" : formatDayLabel(s.day),
        status: s.status === "completed" ? "completed" : "in_progress",
        activityAt,
        summaryPrimary: `평가 완료 ${evaluated} / ${total}개`,
        summarySecondary: `알고 있어요 ${c.known}개 · 다시 볼래요 ${c.review}개`,
        detailHref: `/history/${s.id}`,
      });
    }

    for (const t of testSessions) {
      const activityAt =
        t.status === "submitted" && t.submitted_at ? t.submitted_at : t.started_at;
      if (!isWithinRange(activityAt, params.range.startKey, params.range.endKey)) {
        continue;
      }
      daySet.add(t.day);
      const isCompleted = t.status === "submitted";
      unified.push({
        id: t.id,
        kind: "test",
        day: t.day,
        dayLabel: formatDayLabel(t.day),
        status: isCompleted ? "completed" : "in_progress",
        activityAt,
        summaryPrimary: isCompleted
          ? `${t.score ?? 0}점 · 정답 ${t.correct_count ?? 0} / ${t.question_count}문제`
          : `진행 중 (${t.current_index + 1} / ${t.question_count}문제)`,
        summarySecondary: isCompleted ? "제출 완료" : "응시 중",
        detailHref: isCompleted ? `/test/${t.id}/result` : `/test/${t.id}`,
      });
    }

    unified.sort((a, b) => {
      if (a.activityAt !== b.activityAt) {
        return a.activityAt < b.activityAt ? 1 : -1;
      }
      return a.id < b.id ? 1 : -1;
    });

    const filtered = unified.filter((item) => {
      if (params.typeFilter !== "all" && item.kind !== params.typeFilter) {
        return false;
      }
      if (params.dayFilter !== "all" && item.day !== params.dayFilter) {
        return false;
      }
      if (params.statusFilter !== "all" && item.status !== params.statusFilter) {
        return false;
      }
      return true;
    });

    const pageSize = params.pageSize ?? 10;
    const start = (Math.max(1, params.page) - 1) * pageSize;
    const paged = filtered.slice(start, start + pageSize);

    return {
      status: "ok",
      data: {
        studyWordCount: studyWordSet.size,
        reviewWordCount: reviewWordSet.size,
        completedTestCount,
        testAccuracy,
        dailyActivity,
        availableDays: Array.from(daySet).sort(),
        items: paged,
        totalFilteredCount: filtered.length,
      },
    };
  } catch {
    return { status: "error", data: null };
  }
}

export interface StudySessionDetail {
  id: string;
  day: string;
  dayLabel: string;
  sessionType: "all" | "review";
  status: "in_progress" | "completed";
  startedAt: string;
  lastActivityAt: string;
  completedAt: string | null;
  words: {
    id: number;
    word: string;
    meaning: string;
    evaluation: "known" | "review" | "unrated";
    deleted: boolean;
  }[];
}

export async function getStudySessionDetail(sessionId: string): Promise<{
  status: UserDataStatus;
  data: StudySessionDetail | null;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", data: null };
    }

    const { data: session, error: sessionError } = await supabase
      .from("study_sessions")
      .select(
        "id, day, session_type, word_ids, status, started_at, last_activity_at, completed_at"
      )
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (sessionError || !session) {
      return { status: "error", data: null };
    }

    const wordIds = (session.word_ids ?? []) as number[];
    const [evalsRes, wordsRes] = await Promise.all([
      supabase
        .from("study_evaluations")
        .select("word_id, evaluation")
        .eq("session_id", sessionId)
        .eq("user_id", user.id),
      wordIds.length > 0
        ? supabase
            .from("word")
            .select("순번, 단어, 뜻")
            .in("순번", wordIds)
            .returns<{ 순번: number; 단어: string | null; 뜻: string | null }[]>()
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (evalsRes.error || wordsRes.error) {
      return { status: "error", data: null };
    }

    const evalMap = new Map<number, "known" | "review">();
    for (const e of evalsRes.data ?? []) {
      if (e.evaluation === "known" || e.evaluation === "review") {
        evalMap.set(Number(e.word_id), e.evaluation);
      }
    }

    const wordMap = new Map<number, { word: string; meaning: string }>();
    for (const w of wordsRes.data ?? []) {
      wordMap.set(Number(w.순번), {
        word: String(w.단어 ?? ""),
        meaning: String(w.뜻 ?? ""),
      });
    }

    const words = wordIds.map((id) => {
      const found = wordMap.get(Number(id));
      return {
        id: Number(id),
        word: found ? found.word : `삭제된 단어 (#${id})`,
        meaning: found ? found.meaning : "원본 단어가 삭제되었습니다.",
        evaluation: evalMap.get(Number(id)) ?? ("unrated" as const),
        deleted: !found,
      };
    });

    return {
      status: "ok",
      data: {
        id: session.id,
        day: session.day,
        dayLabel: session.day === "all" ? "전체" : formatDayLabel(session.day),
        sessionType: session.session_type === "review" ? "review" : "all",
        status: session.status === "completed" ? "completed" : "in_progress",
        startedAt: session.started_at,
        lastActivityAt: session.last_activity_at,
        completedAt: session.completed_at,
        words,
      },
    };
  } catch {
    return { status: "error", data: null };
  }
}
