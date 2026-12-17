import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateStudyStats,
  clampGoalPercent,
  toSeoulDateKey,
} from "../stats";

test("toSeoulDateKey handles Asia/Seoul midnight boundary", () => {
  // 2026-12-17T15:30:00Z == 2026-12-18 00:30:00 KST
  assert.equal(toSeoulDateKey("2026-12-17T15:30:00Z"), "2026-12-18");
  // 2026-12-17T14:59:59Z == 2026-12-17 23:59:59 KST
  assert.equal(toSeoulDateKey("2026-12-17T14:59:59Z"), "2026-12-17");
});

test("calculateStudyStats deduplicates same word evaluated multiple times on same day", () => {
  const now = new Date("2026-12-18T02:00:00+09:00");
  const stats = calculateStudyStats(
    [
      { wordId: 1, createdAt: "2026-12-18T00:10:00+09:00" },
      { wordId: 1, createdAt: "2026-12-18T01:10:00+09:00" },
      { wordId: 2, createdAt: "2026-12-18T01:20:00+09:00" },
    ],
    now
  );

  assert.equal(stats.todayCompleted, 2);
  assert.equal(stats.streakDays, 1);
  assert.equal(stats.weeklyTotal, 2);
});

test("calculateStudyStats preserves yesterday streak when today has 0 words", () => {
  const now = new Date("2026-12-18T02:00:00+09:00");
  const stats = calculateStudyStats(
    [
      { wordId: 10, createdAt: "2026-12-17T10:00:00+09:00" },
      { wordId: 11, createdAt: "2026-12-16T10:00:00+09:00" },
    ],
    now
  );

  assert.equal(stats.todayCompleted, 0);
  assert.equal(stats.streakDays, 2);
});

test("clampGoalPercent caps progress bar at 100%", () => {
  assert.equal(clampGoalPercent(25, 20), 100);
  assert.equal(clampGoalPercent(12, 20), 60);
  assert.equal(clampGoalPercent(0, 0), 0);
});

import { getDailyGoalStatusMessage } from "../stats";

test("getDailyGoalStatusMessage returns accurate messages for all states", () => {
  assert.equal(
    getDailyGoalStatusMessage(0, 20),
    "오늘의 첫 단어를 시작해보세요."
  );
  assert.equal(
    getDailyGoalStatusMessage(12, 20),
    "목표까지 8단어 남았어요."
  );
  assert.equal(
    getDailyGoalStatusMessage(20, 20),
    "오늘의 목표를 달성했어요!"
  );
  assert.equal(
    getDailyGoalStatusMessage(25, 20),
    "목표보다 5단어 더 학습했어요!"
  );
});
