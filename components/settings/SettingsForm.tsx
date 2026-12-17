"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { createClient } from "@/lib/supabase/client";

export function SettingsForm({ initialGoal }: { initialGoal: number }) {
  const router = useRouter();
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [goalInput, setGoalInput] = useState(String(initialGoal));
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setIsError(true);
      setStatusMessage("로그인 후 설정을 저장할 수 있어요.");
      return;
    }

    const parsed = Number(goalInput);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      setIsError(true);
      setStatusMessage("하루 학습 목표는 1 이상의 정수로 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    setIsError(false);
    setStatusMessage(null);

    const { error } = await supabase.from("user_settings").upsert(
      {
        user_id: user.id,
        daily_goal: parsed,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" }
    );

    setIsSaving(false);

    if (error) {
      setIsError(true);
      setStatusMessage("설정을 저장하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    setStatusMessage("하루 학습 목표가 저장되었습니다.");
    router.refresh();
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="max-w-md space-y-4 rounded-2xl border border-slate-200/80 bg-white p-6"
    >
      <div>
        <label
          htmlFor="daily-goal-input"
          className="block text-sm font-bold text-[#161726]"
        >
          하루 학습 목표 (단어 수)
        </label>
        <input
          id="daily-goal-input"
          type="number"
          min={1}
          step={1}
          value={goalInput}
          onChange={(e) => setGoalInput(e.target.value)}
          className="mt-2 w-full rounded-xl border border-slate-200 bg-[#f5f6fa] px-3.5 py-2.5 text-sm font-semibold text-[#161726] focus:border-[#161726] focus:bg-white focus:outline-none"
        />
      </div>

      {statusMessage && (
        <p
          className={`text-xs font-semibold ${
            isError ? "text-red-600" : "text-emerald-700"
          }`}
        >
          {statusMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={isSaving}
        className="inline-flex rounded-full bg-[#d4f068] px-5 py-2.5 text-xs font-bold text-[#161726] transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        {isSaving ? "저장 중..." : "저장하기"}
      </button>
    </form>
  );
}
