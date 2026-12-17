"use client";

import { useState } from "react";
import { GoalSettingModal } from "@/components/GoalSettingModal";

export function GoalChangeButton({ currentGoal }: { currentGoal: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-[#161726] transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#161726]"
      >
        목표 변경
      </button>
      <GoalSettingModal
        currentGoal={currentGoal}
        open={open}
        onClose={() => setOpen(false)}
      />
    </>
  );
}
