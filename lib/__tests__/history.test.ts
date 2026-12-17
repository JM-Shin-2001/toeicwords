import assert from "node:assert/strict";
import test from "node:test";
import { resolveDateRange } from "../history-data";

test("resolveDateRange calculates 7d and 30d ranges in Asia/Seoul", () => {
  const now = new Date("2026-12-18T02:00:00+09:00");
  const r7 = resolveDateRange("7d", undefined, undefined, now);
  assert.equal(r7.startKey, "2026-12-12");
  assert.equal(r7.endKey, "2026-12-18");
  assert.equal(r7.invalidRange, false);

  const r30 = resolveDateRange("30d", undefined, undefined, now);
  assert.equal(r30.startKey, "2026-11-19");
  assert.equal(r30.endKey, "2026-12-18");
});

test("resolveDateRange flags invalid custom range when start > end", () => {
  const r = resolveDateRange("custom", "2026-12-20", "2026-12-18");
  assert.equal(r.invalidRange, true);
});
