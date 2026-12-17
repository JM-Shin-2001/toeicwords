import { toSeoulDateKey, getSeoulWeekDateKeys } from "@/lib/stats";
import { createClient } from "@/lib/supabase/server";
import { TestOption } from "@/lib/test-generator";
import { UserDataStatus } from "@/lib/user-data";

export interface TestSessionRow {
  id: string;
  day: string;
  status: "in_progress" | "submitted";
  question_count: number;
  current_index: number;
  version: number;
  correct_count: number | null;
  score: number | null;
  started_at: string;
  submitted_at: string | null;
}

export interface PlayableTestQuestion {
  id: string;
  question_order: number;
  word_id: number;
  word: string;
  options: TestOption[];
  selected_option_id: string | null;
}

export interface GradedTestQuestion extends PlayableTestQuestion {
  correct_option_id: string;
  is_correct: boolean;
}

export interface DayTestStats {
  recentScore: number | null;
  attemptCount: number;
}

export async function getTestOverview(): Promise<{
  status: UserDataStatus;
  dayStats: Record<string, DayTestStats>;
  inProgressSession: TestSessionRow | null;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", dayStats: {}, inProgressSession: null };
    }

    const { data, error } = await supabase
      .from("test_sessions")
      .select(
        "id, day, status, question_count, current_index, version, correct_count, score, started_at, submitted_at"
      )
      .eq("user_id", user.id)
      .order("started_at", { ascending: false });

    if (error) {
      return { status: "error", dayStats: {}, inProgressSession: null };
    }

    const sessions = (data ?? []) as TestSessionRow[];
    const inProgressSession =
      sessions.find((s) => s.status === "in_progress") ?? null;

    const dayStats: Record<string, DayTestStats> = {};
    for (const s of sessions) {
      if (s.status !== "submitted") continue;
      const existing = dayStats[s.day];
      if (!existing) {
        dayStats[s.day] = {
          recentScore: s.score !== null ? Number(s.score) : null,
          attemptCount: 1,
        };
      } else {
        existing.attemptCount += 1;
      }
    }

    return { status: "ok", dayStats, inProgressSession };
  } catch {
    return { status: "error", dayStats: {}, inProgressSession: null };
  }
}

export async function getTestSessionForPlay(sessionId: string): Promise<{
  status: UserDataStatus;
  session: TestSessionRow | null;
  questions: PlayableTestQuestion[];
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", session: null, questions: [] };
    }

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select(
        "id, day, status, question_count, current_index, version, correct_count, score, started_at, submitted_at"
      )
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (sessionError || !session) {
      return { status: "error", session: null, questions: [] };
    }

    // 제출 전에는 correct_option_id와 is_correct를 절대 조회/반환하지 않음
    const { data: questions, error: qError } = await supabase
      .from("test_questions")
      .select("id, question_order, word_id, word, options, selected_option_id")
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .order("question_order", { ascending: true });

    if (qError) {
      return { status: "error", session: null, questions: [] };
    }

    return {
      status: "ok",
      session: session as TestSessionRow,
      questions: (questions ?? []) as PlayableTestQuestion[],
    };
  } catch {
    return { status: "error", session: null, questions: [] };
  }
}

export async function getTestResult(sessionId: string): Promise<{
  status: UserDataStatus;
  session: TestSessionRow | null;
  questions: GradedTestQuestion[];
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { status: "unauthenticated", session: null, questions: [] };
    }

    const { data: session, error: sessionError } = await supabase
      .from("test_sessions")
      .select(
        "id, day, status, question_count, current_index, version, correct_count, score, started_at, submitted_at"
      )
      .eq("id", sessionId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (sessionError || !session || session.status !== "submitted") {
      return { status: "error", session: null, questions: [] };
    }

    const { data: questions, error: qError } = await supabase
      .from("test_questions")
      .select(
        "id, question_order, word_id, word, options, selected_option_id, correct_option_id, is_correct"
      )
      .eq("session_id", sessionId)
      .eq("user_id", user.id)
      .order("question_order", { ascending: true });

    if (qError) {
      return { status: "error", session: null, questions: [] };
    }

    return {
      status: "ok",
      session: session as TestSessionRow,
      questions: (questions ?? []) as GradedTestQuestion[],
    };
  } catch {
    return { status: "error", session: null, questions: [] };
  }
}

export async function getWeeklyTestAccuracy(): Promise<number | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const { data, error } = await supabase
      .from("test_sessions")
      .select("correct_count, question_count, submitted_at")
      .eq("user_id", user.id)
      .eq("status", "submitted");

    if (error || !data || data.length === 0) {
      return null;
    }

    const todayKey = toSeoulDateKey(new Date());
    const weekSet = new Set(getSeoulWeekDateKeys(todayKey));

    let totalCorrect = 0;
    let totalQuestions = 0;

    for (const row of data) {
      if (!row.submitted_at) continue;
      const submittedKey = toSeoulDateKey(row.submitted_at);
      if (weekSet.has(submittedKey)) {
        totalCorrect += Number(row.correct_count ?? 0);
        totalQuestions += Number(row.question_count ?? 0);
      }
    }

    if (totalQuestions === 0) {
      return null;
    }

    return Math.round((totalCorrect / totalQuestions) * 100);
  } catch {
    return null;
  }
}

export async function getUserSubmittedTests(): Promise<TestSessionRow[]> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return [];
    }

    const { data } = await supabase
      .from("test_sessions")
      .select(
        "id, day, status, question_count, current_index, version, correct_count, score, started_at, submitted_at"
      )
      .eq("user_id", user.id)
      .eq("status", "submitted")
      .order("submitted_at", { ascending: false });

    return (data ?? []) as TestSessionRow[];
  } catch {
    return [];
  }
}
