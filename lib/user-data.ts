import { createClient } from "@/lib/supabase/server";
import {
  calculateStudyStats,
  EvaluationRecord,
  toSeoulDateKey,
  WeeklyStudyPoint,
} from "@/lib/stats";
import { WordItem } from "@/lib/word-queries";

export type UserDataStatus = "ok" | "unauthenticated" | "error";

export interface UserStudySessionRow {
  id: string;
  day: string;
  session_type: "all" | "review";
  word_ids: number[];
  current_index: number;
  status: "in_progress" | "completed";
  version: number;
  started_at: string;
  last_activity_at: string;
  completed_at: string | null;
}

export interface UserDashboardSummary {
  dailyGoal: number;
  todayCompleted: number;
  streakDays: number;
  reviewCount: number;
  weeklyStudy: WeeklyStudyPoint[];
  weeklyTotal: number;
  inProgressSession: UserStudySessionRow | null;
  completedDays: Set<string>;
  inProgressDays: Set<string>;
}

const PAGE_SIZE = 1000;

export async function getUserDashboardSummary(): Promise<{
  status: UserDataStatus;
  data: UserDashboardSummary | null;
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

    const todayKey = toSeoulDateKey(new Date());
    const [settingsRes, dailyGoalRes, reviewRes, sessionsRes] = await Promise.all([
      supabase
        .from("user_settings")
        .select("daily_goal")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase
        .from("daily_goals")
        .select("target_words")
        .eq("user_id", user.id)
        .eq("goal_date", todayKey)
        .maybeSingle(),
      supabase
        .from("user_word_status")
        .select("word_id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("latest_evaluation", "review"),
      supabase
        .from("study_sessions")
        .select(
          "id, day, session_type, word_ids, current_index, status, version, started_at, last_activity_at, completed_at"
        )
        .eq("user_id", user.id)
        .order("last_activity_at", { ascending: false }),
    ]);

    if (settingsRes.error || reviewRes.error || sessionsRes.error) {
      return { status: "error", data: null };
    }

    // 평가 기록 전체 페이지네이션 조회 (행 제한 누락 방지)
    const evalRecords: EvaluationRecord[] = [];
    let from = 0;
    while (true) {
      const { data: evalData, error: evalError } = await supabase
        .from("study_evaluations")
        .select("word_id, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: true })
        .range(from, from + PAGE_SIZE - 1);

      if (evalError) {
        return { status: "error", data: null };
      }
      if (!evalData || evalData.length === 0) {
        break;
      }
      for (const row of evalData) {
        evalRecords.push({
          wordId: Number(row.word_id),
          createdAt: String(row.created_at),
        });
      }
      if (evalData.length < PAGE_SIZE) {
        break;
      }
      from += PAGE_SIZE;
    }

    const stats = calculateStudyStats(evalRecords);
    const sessions = (sessionsRes.data ?? []) as UserStudySessionRow[];
    const inProgressSession =
      sessions.find((s) => s.status === "in_progress") ?? null;

    const completedDays = new Set<string>();
    const inProgressDays = new Set<string>();
    for (const s of sessions) {
      if (s.status === "completed") {
        completedDays.add(s.day);
      } else if (s.status === "in_progress") {
        inProgressDays.add(s.day);
      }
    }

    return {
      status: "ok",
      data: {
        dailyGoal:
          dailyGoalRes.data?.target_words ?? settingsRes.data?.daily_goal ?? 20,
        todayCompleted: stats.todayCompleted,
        streakDays: stats.streakDays,
        reviewCount: reviewRes.count ?? 0,
        weeklyStudy: stats.weeklyStudy,
        weeklyTotal: stats.weeklyTotal,
        inProgressSession,
        completedDays,
        inProgressDays,
      },
    };
  } catch {
    return { status: "error", data: null };
  }
}

export async function getUserSavedWordIds(): Promise<{
  status: UserDataStatus;
  data: number[];
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }

    const { data, error } = await supabase
      .from("saved_words")
      .select("word_id")
      .eq("user_id", user.id);

    if (error) {
      return { status: "error", data: [] };
    }

    return {
      status: "ok",
      data: (data ?? []).map((r) => Number(r.word_id)),
    };
  } catch {
    return { status: "error", data: [] };
  }
}

export async function getUserReviewWords(): Promise<{
  status: UserDataStatus;
  data: WordItem[];
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }

    const { data: statusRows, error: statusError } = await supabase
      .from("user_word_status")
      .select("word_id")
      .eq("user_id", user.id)
      .eq("latest_evaluation", "review")
      .order("updated_at", { ascending: false });

    if (statusError) {
      return { status: "error", data: [] };
    }

    const wordIds = (statusRows ?? []).map((r) => Number(r.word_id));
    if (wordIds.length === 0) {
      return { status: "ok", data: [] };
    }

    const { data: wordRows, error: wordError } = await supabase
      .from("word")
      .select("순번, Day, 단어, 뜻")
      .in("순번", wordIds)
      .order("순번", { ascending: true })
      .returns<
        { 순번: number; Day: string | null; 단어: string | null; 뜻: string | null }[]
      >();

    if (wordError) {
      return { status: "error", data: [] };
    }

    return {
      status: "ok",
      data: (wordRows ?? []).map((row) => ({
        id: Number(row.순번),
        day: String(row.Day ?? ""),
        word: String(row.단어 ?? ""),
        meaning: String(row.뜻 ?? ""),
      })),
    };
  } catch {
    return { status: "error", data: [] };
  }
}

export async function getUserSessions(): Promise<{
  status: UserDataStatus;
  data: (UserStudySessionRow & { knownCount: number; reviewCount: number })[];
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", data: [] };
    }

    const { data: sessions, error: sessionsError } = await supabase
      .from("study_sessions")
      .select(
        "id, day, session_type, word_ids, current_index, status, version, started_at, last_activity_at, completed_at"
      )
      .eq("user_id", user.id)
      .order("last_activity_at", { ascending: false });

    if (sessionsError) {
      return { status: "error", data: [] };
    }

    const { data: evals, error: evalsError } = await supabase
      .from("study_evaluations")
      .select("session_id, evaluation")
      .eq("user_id", user.id);

    if (evalsError) {
      return { status: "error", data: [] };
    }

    const countsMap = new Map<string, { known: number; review: number }>();
    for (const e of evals ?? []) {
      const entry = countsMap.get(e.session_id) ?? { known: 0, review: 0 };
      if (e.evaluation === "known") {
        entry.known += 1;
      } else if (e.evaluation === "review") {
        entry.review += 1;
      }
      countsMap.set(e.session_id, entry);
    }

    return {
      status: "ok",
      data: ((sessions ?? []) as UserStudySessionRow[]).map((s) => {
        const c = countsMap.get(s.id) ?? { known: 0, review: 0 };
        return {
          ...s,
          knownCount: c.known,
          reviewCount: c.review,
        };
      }),
    };
  } catch {
    return { status: "error", data: [] };
  }
}

export interface ActiveReviewSession {
  session: UserStudySessionRow;
  words: WordItem[];
  evaluations: Record<number, "known" | "review">;
}

export async function getInProgressReviewSession(): Promise<{
  status: UserDataStatus;
  data: ActiveReviewSession | null;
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

    const { data: sessionRow, error: sessionError } = await supabase
      .from("study_sessions")
      .select(
        "id, day, session_type, word_ids, current_index, status, version, started_at, last_activity_at, completed_at"
      )
      .eq("user_id", user.id)
      .eq("session_type", "review")
      .eq("status", "in_progress")
      .order("last_activity_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (sessionError) {
      return { status: "error", data: null };
    }

    if (!sessionRow) {
      return { status: "ok", data: null };
    }

    const session = sessionRow as UserStudySessionRow;
    if (!session.word_ids || session.word_ids.length === 0) {
      return { status: "ok", data: null };
    }

    const [wordsRes, evalsRes] = await Promise.all([
      supabase
        .from("word")
        .select("순번, Day, 단어, 뜻")
        .in("순번", session.word_ids)
        .returns<
          { 순번: number; Day: string | null; 단어: string | null; 뜻: string | null }[]
        >(),
      supabase
        .from("study_evaluations")
        .select("word_id, evaluation")
        .eq("session_id", session.id)
        .eq("user_id", user.id),
    ]);

    if (wordsRes.error || evalsRes.error) {
      return { status: "error", data: null };
    }

    const wordMap = new Map<number, WordItem>();
    for (const row of wordsRes.data ?? []) {
      wordMap.set(Number(row.순번), {
        id: Number(row.순번),
        day: String(row.Day ?? ""),
        word: String(row.단어 ?? ""),
        meaning: String(row.뜻 ?? ""),
      });
    }

    const orderedWords: WordItem[] = [];
    for (const id of session.word_ids) {
      const w = wordMap.get(Number(id));
      if (w) {
        orderedWords.push(w);
      }
    }

    const evaluations: Record<number, "known" | "review"> = {};
    for (const e of evalsRes.data ?? []) {
      if (e.evaluation === "known" || e.evaluation === "review") {
        evaluations[Number(e.word_id)] = e.evaluation;
      }
    }

    return {
      status: "ok",
      data: {
        session,
        words: orderedWords,
        evaluations,
      },
    };
  } catch {
    return { status: "error", data: null };
  }
}
