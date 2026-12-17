"use server";

import { createClient } from "@/lib/supabase/server";
import { generateTestQuestions } from "@/lib/test-generator";
import { getAllWords, getWordsByDay } from "@/lib/word-queries";

export async function startTestSessionAction(
  rawDay: string,
  requestedCount: number
): Promise<{ sessionId?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "로그인 후 테스트를 시작할 수 있어요." };
  }

  const [dayRes, allRes] = await Promise.all([
    getWordsByDay(rawDay),
    getAllWords(),
  ]);

  if (dayRes.status === "error" || allRes.status === "error") {
    return { error: "단어 데이터를 불러오지 못했어요." };
  }

  const targetCount =
    requestedCount <= 0 ? dayRes.data.length : requestedCount;
  const generated = generateTestQuestions(
    dayRes.data,
    allRes.data,
    targetCount
  );

  if (generated.length === 0) {
    return { error: "출제 가능한 문항이 없어요." };
  }

  // 기존 로그인 사용자의 public.users 행이 없는 경우 자동 보정
  await supabase.from("users").upsert(
    {
      id: user.id,
      email: user.email ?? null,
      full_name:
        (typeof user.user_metadata?.full_name === "string" &&
          user.user_metadata.full_name) ||
        (typeof user.user_metadata?.name === "string" &&
          user.user_metadata.name) ||
        null,
      avatar_url:
        typeof user.user_metadata?.avatar_url === "string"
          ? user.user_metadata.avatar_url
          : null,
    },
    { onConflict: "id" }
  );

  const { data: sessionRow, error: sessionError } = await supabase
    .from("test_sessions")
    .insert({
      user_id: user.id,
      day: rawDay,
      status: "in_progress",
      question_count: generated.length,
      current_index: 0,
    })
    .select("id")
    .single();

  if (sessionError || !sessionRow) {
    return { error: "테스트 회차를 생성하지 못했어요." };
  }

  const questionRows = generated.map((q, idx) => ({
    session_id: sessionRow.id,
    user_id: user.id,
    question_order: idx,
    word_id: q.wordId,
    word: q.word,
    options: q.options,
    correct_option_id: q.correctOptionId,
  }));

  const { error: qError } = await supabase
    .from("test_questions")
    .insert(questionRows);

  if (qError) {
    return { error: "테스트 문항을 저장하지 못했어요." };
  }

  return { sessionId: sessionRow.id };
}
