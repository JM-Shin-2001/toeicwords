"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { toSeoulDateKey } from "@/lib/stats";
import { createClient } from "@/lib/supabase/client";

interface GoalSettingModalProps {
  currentGoal: number;
  open: boolean;
  onClose: () => void;
}

const QUICK_GOALS = [10, 20, 30, 50];

export function GoalSettingModal({
  currentGoal,
  open,
  onClose,
}: GoalSettingModalProps) {
  const router = useRouter();
  const { user } = useAuth();
  const [supabase] = useState(() => createClient());
  const [goalInput, setGoalInput] = useState(String(currentGoal));
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setErrorMsg("로그인 후 목표를 변경할 수 있어요.");
      return;
    }

    const parsed = Number(goalInput);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
      setErrorMsg("1~200 사이의 정수로 입력해 주세요.");
      return;
    }

    setIsSaving(true);
    setErrorMsg(null);

    const todayKey = toSeoulDateKey(new Date());
    const { error } = await supabase.rpc("save_daily_goal", {
      p_goal_date: todayKey,
      p_target_words: parsed,
    });

    setIsSaving(false);

    if (error) {
      setErrorMsg("목표를 저장하지 못했어요. 다시 시도해 주세요.");
      return;
    }

    onClose();
    router.refresh();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="goal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <form
        onSubmit={(e) => void handleSave(e)}
        className="relative z-10 w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-xl"
      >
        <h2 id="goal-modal-title" className="text-lg font-bold text-[#161726]">
          하루 학습 목표 설정
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          매일 학습할 단어 수를 정해보세요. (단어 학습·복습 고유 단어 기준)
        </p>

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
            htmlFor="modal-goal-input"
            className="block text-xs font-semibold text-slate-600"
          >
            직접 입력 (1~200단어)
          </label>
          <input
            id="modal-goal-input"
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
          변경한 목표는 오늘부터 적용됩니다.
        </p>

        {errorMsg && (
          <p className="mt-2 text-xs font-semibold text-red-600">{errorMsg}</p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="rounded-full bg-[#161726] px-5 py-2 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50"
          >
            {isSaving ? "저장 중..." : "저장"}
          </button>
        </div>
      </form>
    </div>
  );
}
