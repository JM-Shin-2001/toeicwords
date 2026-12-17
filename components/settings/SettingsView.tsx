"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { toSeoulDateKey } from "@/lib/stats";
import { createClient } from "@/lib/supabase/client";

export interface SettingsInitialData {
  email: string;
  avatarUrl: string | null;
  displayName: string;
  targetScore: number;
  dailyGoal: number;
  todayCompleted: number;
  keyboardShortcuts: boolean;
  cardFontSize: "normal" | "large";
  cardTransitions: boolean;
}

const QUICK_GOALS = [10, 20, 30, 50];

export function SettingsView({ initial }: { initial: SettingsInitialData }) {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [supabase] = useState(() => createClient());

  // 1. 프로필 상태
  const [savedName, setSavedName] = useState(initial.displayName);
  const [nameInput, setNameInput] = useState(initial.displayName);
  const [savedTargetScore, setSavedTargetScore] = useState(initial.targetScore);
  const [targetScoreInput, setTargetScoreInput] = useState(
    String(initial.targetScore)
  );
  const [nameSaving, setNameSaving] = useState(false);
  const [nameMsg, setNameMsg] = useState<{ text: string; err: boolean } | null>(
    null
  );

  // 2. 하루 학습 목표 상태
  const [savedGoal, setSavedGoal] = useState(initial.dailyGoal);
  const [goalInput, setGoalInput] = useState(String(initial.dailyGoal));
  const [goalSaving, setGoalSaving] = useState(false);
  const [goalMsg, setGoalMsg] = useState<{ text: string; err: boolean } | null>(
    null
  );

  // 3. 학습 환경 상태
  const [savedEnv, setSavedEnv] = useState({
    keyboardShortcuts: initial.keyboardShortcuts,
    cardFontSize: initial.cardFontSize,
    cardTransitions: initial.cardTransitions,
  });
  const [envInput, setEnvInput] = useState(savedEnv);
  const [envSaving, setEnvSaving] = useState(false);
  const [envMsg, setEnvMsg] = useState<{ text: string; err: boolean } | null>(
    null
  );

  const nameDirty =
    nameInput.trim() !== savedName ||
    Number(targetScoreInput) !== savedTargetScore;
  const goalDirty = Number(goalInput) !== savedGoal;
  const envDirty =
    envInput.keyboardShortcuts !== savedEnv.keyboardShortcuts ||
    envInput.cardFontSize !== savedEnv.cardFontSize ||
    envInput.cardTransitions !== savedEnv.cardTransitions;
  const anyDirty = nameDirty || goalDirty || envDirty;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || nameSaving) return;
    const trimmed = nameInput.trim();
    if (trimmed.length < 1 || trimmed.length > 30) {
      setNameMsg({
        text: "표시 이름은 1~30자 사이로 입력해 주세요.",
        err: true,
      });
      return;
    }
    const parsedScore = Number(targetScoreInput);
    if (!Number.isInteger(parsedScore) || parsedScore < 100 || parsedScore > 990) {
      setNameMsg({
        text: "목표 점수는 100~990 사이의 정수로 입력해 주세요.",
        err: true,
      });
      return;
    }

    setNameSaving(true);
    setNameMsg(null);
    const [userRes, scoreRes] = await Promise.all([
      supabase
        .from("users")
        .upsert(
          { id: user.id, email: user.email ?? null, full_name: trimmed },
          { onConflict: "id" }
        ),
      supabase.from("user_settings").upsert(
        {
          user_id: user.id,
          target_score: parsedScore,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" }
      ),
    ]);
    setNameSaving(false);

    if (userRes.error || scoreRes.error) {
      setNameMsg({ text: "프로필을 저장하지 못했어요.", err: true });
      return;
    }
    setSavedName(trimmed);
    setNameInput(trimmed);
    setSavedTargetScore(parsedScore);
    setNameMsg({ text: "프로필이 저장되었습니다.", err: false });
    router.refresh();
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || goalSaving) return;
    const parsed = Number(goalInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
      setGoalMsg({
        text: "하루 학습 목표는 1~200 사이의 정수로 입력해 주세요.",
        err: true,
      });
      return;
    }

    setGoalSaving(true);
    setGoalMsg(null);
    const { error } = await supabase.rpc("save_daily_goal", {
      p_goal_date: toSeoulDateKey(new Date()),
      p_target_words: parsed,
    });
    setGoalSaving(false);

    if (error) {
      setGoalMsg({ text: "목표를 저장하지 못했어요.", err: true });
      return;
    }
    setSavedGoal(parsed);
    setGoalMsg({ text: "하루 학습 목표가 저장되었습니다.", err: false });
    router.refresh();
  };

  const handleSaveEnv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || envSaving) return;

    setEnvSaving(true);
    setEnvMsg(null);
    const { error } = await supabase.from("user_settings").upsert(
      {
        user_id: user.id,
        keyboard_shortcuts: envInput.keyboardShortcuts,
        card_font_size: envInput.cardFontSize,
        card_transitions: envInput.cardTransitions,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );
    setEnvSaving(false);

    if (error) {
      setEnvMsg({ text: "학습 환경을 저장하지 못했어요.", err: true });
      return;
    }
    setSavedEnv(envInput);
    setEnvMsg({ text: "학습 환경이 저장되었습니다.", err: false });
    router.refresh();
  };

  const handleSignOut = async () => {
    if (
      anyDirty &&
      !window.confirm(
        "저장하지 않은 변경 사항이 있습니다. 그래도 로그아웃할까요?"
      )
    ) {
      return;
    }
    await signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* 1. 프로필 카드 */}
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="rounded-2xl border border-slate-200/80 bg-white p-6"
      >
        <h2 className="text-lg font-bold text-[#161726]">프로필</h2>
        <div className="mt-4 flex items-center gap-4">
          {initial.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={initial.avatarUrl}
              alt={savedName}
              className="h-12 w-12 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#161726] text-base font-bold text-[#d4f068]">
              {savedName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-400">이메일 (읽기 전용)</p>
            <p className="truncate text-sm font-semibold text-[#161726]">
              {initial.email || "—"}
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings-display-name"
              className="block text-xs font-semibold text-slate-600"
            >
              표시 이름 (1~30자)
            </label>
            <input
              id="settings-display-name"
              type="text"
              maxLength={30}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f5f6fa] px-3.5 py-2.5 text-sm font-semibold text-[#161726] focus:border-[#161726] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="settings-target-score"
              className="block text-xs font-semibold text-slate-600"
            >
              목표 점수 (100~990점)
            </label>
            <input
              id="settings-target-score"
              type="number"
              min={100}
              max={990}
              step={5}
              value={targetScoreInput}
              onChange={(e) => setTargetScoreInput(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f5f6fa] px-3.5 py-2.5 text-sm font-semibold text-[#161726] focus:border-[#161726] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {nameMsg && (
          <p
            className={`mt-2 text-xs font-semibold ${
              nameMsg.err ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {nameMsg.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!nameDirty || nameSaving}
            className="rounded-full bg-[#d4f068] px-5 py-2 text-xs font-bold text-[#161726] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {nameSaving ? "저장 중..." : "저장"}
          </button>
          {nameDirty && (
            <button
              type="button"
              onClick={() => {
                setNameInput(savedName);
                setTargetScoreInput(String(savedTargetScore));
                setNameMsg(null);
              }}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              변경 취소
            </button>
          )}
        </div>
      </form>

      {/* 2. 하루 학습 목표 카드 */}
      <form
        onSubmit={(e) => void handleSaveGoal(e)}
        className="rounded-2xl border border-slate-200/80 bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#161726]">하루 학습 목표</h2>
          <span className="text-xs font-semibold text-slate-500">
            오늘 학습: {initial.todayCompleted} / {savedGoal}단어
          </span>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {QUICK_GOALS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setGoalInput(String(val))}
              className={`rounded-xl py-2 text-xs font-bold transition-colors ${
                Number(goalInput) === val
                  ? "bg-[#d4f068] text-[#161726]"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {val}단어
            </button>
          ))}
        </div>

        <div className="mt-4">
          <label
            htmlFor="settings-daily-goal"
            className="block text-xs font-semibold text-slate-600"
          >
            직접 입력 (1~200단어)
          </label>
          <input
            id="settings-daily-goal"
            type="number"
            min={1}
            max={200}
            step={1}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-[#f5f6fa] px-3.5 py-2.5 text-sm font-semibold text-[#161726] focus:border-[#161726] focus:bg-white focus:outline-none"
          />
        </div>

        <p className="mt-2.5 text-[11px] text-slate-500">
          변경한 목표는 오늘부터 적용됩니다. 단어 학습과 복습에서 평가한 단어를
          세며, 같은 날 같은 단어는 한 번만 계산합니다.
        </p>

        {goalMsg && (
          <p
            className={`mt-2 text-xs font-semibold ${
              goalMsg.err ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {goalMsg.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!goalDirty || goalSaving}
            className="rounded-full bg-[#d4f068] px-5 py-2 text-xs font-bold text-[#161726] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {goalSaving ? "저장 중..." : "저장"}
          </button>
          {goalDirty && (
            <button
              type="button"
              onClick={() => {
                setGoalInput(String(savedGoal));
                setGoalMsg(null);
              }}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              변경 취소
            </button>
          )}
        </div>
      </form>

      {/* 3. 학습 환경 카드 */}
      <form
        onSubmit={(e) => void handleSaveEnv(e)}
        className="rounded-2xl border border-slate-200/80 bg-white p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#161726]">학습 환경</h2>
          <button
            type="button"
            onClick={() =>
              setEnvInput({
                keyboardShortcuts: true,
                cardFontSize: "normal",
                cardTransitions: true,
              })
            }
            className="text-xs font-semibold text-slate-500 underline-offset-4 hover:text-[#161726] hover:underline"
          >
            기본값으로 되돌리기
          </button>
        </div>
        <p className="mt-1 text-[11px] text-slate-500">
          기본값 되돌리기는 아래 3개 학습 환경 항목에만 적용됩니다.
        </p>

        <div className="mt-4 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#161726]">키보드 단축키</p>
              <p className="text-xs text-slate-500">
                단어장·학습·복습·테스트의 단축키 사용 여부
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={envInput.keyboardShortcuts}
              onClick={() =>
                setEnvInput((p) => ({
                  ...p,
                  keyboardShortcuts: !p.keyboardShortcuts,
                }))
              }
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                envInput.keyboardShortcuts
                  ? "bg-[#d4f068] text-[#161726]"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {envInput.keyboardShortcuts ? "켜짐" : "꺼짐"}
            </button>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#161726]">
                학습 카드 글자 크기
              </p>
              <p className="text-xs text-slate-500">
                카드의 영어 단어와 한국어 뜻 크기
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-[#f5f6fa] p-1 text-xs font-bold">
              {(
                [
                  ["normal", "보통"],
                  ["large", "크게"],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    setEnvInput((p) => ({ ...p, cardFontSize: val }))
                  }
                  className={`rounded-lg px-3 py-1 ${
                    envInput.cardFontSize === val
                      ? "bg-white text-[#161726] shadow-xs"
                      : "text-slate-500"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#161726]">카드 전환 효과</p>
              <p className="text-xs text-slate-500">
                모션 감소 설정이 켜져 있으면 자동으로 제한됩니다
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={envInput.cardTransitions}
              onClick={() =>
                setEnvInput((p) => ({
                  ...p,
                  cardTransitions: !p.cardTransitions,
                }))
              }
              className={`rounded-full px-4 py-1.5 text-xs font-bold ${
                envInput.cardTransitions
                  ? "bg-[#d4f068] text-[#161726]"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {envInput.cardTransitions ? "켜짐" : "꺼짐"}
            </button>
          </div>
        </div>

        {envMsg && (
          <p
            className={`mt-3 text-xs font-semibold ${
              envMsg.err ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {envMsg.text}
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={!envDirty || envSaving}
            className="rounded-full bg-[#d4f068] px-5 py-2 text-xs font-bold text-[#161726] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {envSaving ? "저장 중..." : "저장"}
          </button>
          {envDirty && (
            <button
              type="button"
              onClick={() => {
                setEnvInput(savedEnv);
                setEnvMsg(null);
              }}
              className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600"
            >
              변경 취소
            </button>
          )}
        </div>
      </form>

      {/* 4. 계정 카드 */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6">
        <h2 className="text-lg font-bold text-[#161726]">계정</h2>
        <div className="mt-3 space-y-1 text-sm text-slate-600">
          <p>
            로그인 제공자:{" "}
            <span className="font-semibold text-[#161726]">Google</span>
          </p>
          <p>
            이메일:{" "}
            <span className="font-semibold text-[#161726]">
              {initial.email || "—"}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="mt-5 rounded-full border border-slate-200 bg-white px-5 py-2 text-xs font-bold text-[#161726] hover:bg-slate-50"
        >
          로그아웃
        </button>
      </section>
    </div>
  );
}
